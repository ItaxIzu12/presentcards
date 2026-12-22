"""Push worker: sends birthday reminders and keeps their lifecycle.

Every 30 seconds it looks at the birthdays around today, claims each due
reminder atomically, hands it to the device's push service and records the
outcome. Reminders that were missed while the server, the worker or the push
service was down are caught up until the card expires.
"""
import json
import logging
import os
import time
from collections import defaultdict
from datetime import timedelta, timezone

import wsgi  # noqa: F401  (sets up Django)
from django.contrib.sessions.models import Session
from django.db import close_old_connections
from django.db.models import F, Q
from django.utils.timezone import now
from pywebpush import WebPushException, webpush

from cards.calendar import window
from cards.models import Bucket, Device, Notice, Person, WorkerState
from cards.push import subscription_keys
from cards.reminders import OPEN, claim, claimable, covered, next_try, other, plan, receipt

log = logging.getLogger("sealday.worker")
TICK = 30
# A heartbeat older than this means the worker or the server was down.
GAP = timedelta(minutes=2)
# Taken off the TTL: the push service counts from the moment it accepts the
# message, which can be a connect and a read timeout after Sealday sent it.
# With less than this left nothing is sent; Apple rejects a TTL of zero.
TRANSIT = 20
# How far back a long outage is checked for reminders that never went out.
LOOKBACK = timedelta(days=60)


def due(d, p, t):
    """Reminders that may be created now: (year, kind, end)."""
    for year, kind, at, end, until in plan(d, p, t):
        if at <= t < end and (until is None or t < until):
            yield year, kind, end


def planned(d, p, t):
    """plan(), but one unreadable record never stops everyone else's reminders."""
    try:
        return list(plan(d, p, t))
    except Exception as e:
        log.error("reminder skipped person=%s device=%s: %s", p.pk, d.pk, type(e).__name__)
        return []


def nearby(t, since=None):
    # Local or recipient time can trigger a push. Across UTC-12 to UTC+14
    # only yesterday, today and tomorrow can match, including the grace minute.
    days = Q()
    first = (since or t).astimezone(timezone.utc).date() - timedelta(days=1)
    last = t.astimezone(timezone.utc).date() + timedelta(days=1)
    for offset in range((last - first).days + 1):
        day = first + timedelta(days=offset)
        days |= Q(month=day.month, day=day.day)
        if day.month == 2 and day.day == 28:
            days |= Q(month=2, day=29)
    return Person.objects.filter(days).only("id", "owner_id", "name", "day", "month", "zone")


def candidates(t):
    """Due reminders: (device, person, year, kind, due, end).

    Pages by primary key so no server cursor or transaction spans a push.
    The lookup only filters; claim() decides atomically.
    """
    last = 0
    while True:
        people = list(nearby(t).filter(pk__gt=last).order_by("pk")[:512])
        if not people:
            return
        devices = defaultdict(list)
        for device in Device.objects.filter(owner_id__in={p.owner_id for p in people},
                                            owner__is_active=True):
            devices[device.owner_id].append(device)
        previous = {(row[0], row[1], row[2], row[3]): row[4:]
                    for row in Notice.objects.filter(
                        person_id__in=[p.pk for p in people], year__gte=t.year - 1
                    ).values_list("person_id", "device_id", "year", "kind",
                                  "status", "retry_at", "lease_until", "due_at")}
        for p in people:
            for d in devices[p.owner_id]:
                for year, kind, at, end, until in planned(d, p, t):
                    if not at <= t < end:
                        continue
                    known = previous.get((p.pk, d.pk, year, kind))
                    if known is not None:
                        if claimable(*known, t):
                            yield d, p, year, kind, at, end
                        continue
                    if until is not None and t >= until:
                        continue
                    sent = previous.get((p.pk, d.pk, year, other(kind)))
                    if sent is None or not covered(until, sent[0], sent[2], t):
                        yield d, p, year, kind, at, end
        if len(people) < 512:
            return
        last = people[-1].pk


def payload(n, p, d, again, end):
    # "x" lets the service worker drop a push that arrives after the card expired.
    data = {"id": str(p.pk), "y": n.year, "k": n.kind, "r": receipt(n), "x": int(end.timestamp())}
    if d.keys.get("showName") is True:
        data["name"] = p.name
    if again:
        data["a"] = 1
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def finish(n, **fields):
    """Record the outcome of the attempt this worker claimed, unless it lost the lease."""
    return Notice.objects.filter(pk=n.pk, status="sending", attempts=n.attempts).update(
        lease_until=None, **fields)


def current(d, p, year, kind, t):
    """Device, person, due time and expiry as saved right now, or None.

    A long tick works on rows read minutes ago. Settings changed, a device
    switched off or a person deleted in the meantime must still count.
    """
    d = Device.objects.filter(pk=d.pk, owner__is_active=True).first()
    p = Person.objects.filter(pk=p.pk).first()
    if d and p:
        for y, k, at, end, until in planned(d, p, t):
            if (y, k) == (year, kind) and at <= t < end:
                return d, p, at, end
    return None


def send(d, p, year, kind):
    t = now()
    fresh = current(d, p, year, kind, t)
    if not fresh:
        return
    d, p, at, end = fresh
    claimed = claim(d, p, year, kind, at, t)
    if not claimed:
        return
    n, previous = claimed
    ttl = int((end - now()).total_seconds()) - TRANSIT
    if ttl < 1:
        finish(n, status="expired")
        return
    try:
        webpush(
            subscription_info=dict(endpoint=d.endpoint, keys=subscription_keys(d)),
            data=payload(n, p, d, previous == "scheduled", end),
            vapid_private_key=os.environ["VAPID_PRIVATE"],
            vapid_claims={"sub": "mailto:" + os.environ["CONTACT"]},
            # Keep the message at the push service until the card expires, so a
            # phone that was off or offline still gets it when it comes back.
            ttl=ttl,
            # High urgency asks Android and iOS to wake the device instead of
            # waiting for a maintenance window. The topic lets the push service
            # replace a stored copy of the same reminder instead of queuing two.
            headers={"Urgency": "high", "Topic": f"sealday{n.pk}"},
            timeout=10,
        )
    except WebPushException as e:
        code = e.response.status_code if e.response is not None else None
        if code in (404, 410):
            Device.objects.filter(pk=d.pk).delete()
            WorkerState.objects.filter(pk=1).update(invalid_subscriptions=F("invalid_subscriptions") + 1)
            log.info("push subscription expired (HTTP %s), device removed", code)
            return
        failed(n, now(), end, str(code) if code else "network", code,
               e.response.headers if e.response is not None else None)
        return
    except Exception as e:  # Network errors, timeouts, bad keys.
        failed(n, now(), end, "network" if isinstance(e, (OSError, TimeoutError)) else "config")
        return
    handed = now()
    finish(n, status="delivered", delivered=handed, error="")
    log.info("push handed over notice=%s attempt=%s delay=%ss",
             n.pk, n.attempts, max(0, int((handed - (n.due_at or at)).total_seconds())))


def failed(n, t, end, error, code=None, headers=None):
    at, final = next_try(n.attempts, t, end, code, headers)
    if at:
        finish(n, status="retry", retry_at=at, error=error)
        log.warning("push attempt failed notice=%s attempt=%s error=%s next=%s",
                    n.pk, n.attempts, error, at.isoformat())
    else:
        finish(n, status=final, error=error)
        log.warning("push %s notice=%s attempt=%s error=%s", final, n.pk, n.attempts, error)


def expire(t):
    """Open reminders whose card has expired are never sent."""
    for n in Notice.objects.filter(status__in=OPEN).select_related("person").only(
            "pk", "status", "year", "person__day", "person__month", "person__zone"):
        try:
            over = t >= window(n.person, n.year)[1]
        except Exception as e:
            log.error("expiry not readable notice=%s: %s", n.pk, type(e).__name__)
            continue
        if over:
            Notice.objects.filter(pk=n.pk, status=n.status).update(status="expired", lease_until=None)


def record_missed(since, t):
    """Leave a trace of reminders whose card came and went during an outage.

    Nothing is sent for them. Without a row they would vanish unnoticed. That
    includes reminders already due at the last heartbeat: it is written before
    sending, so a crash right after it leaves them unsent.
    """
    since = max(since, t - LOOKBACK)
    count = 0
    for p in nearby(t, since):
        for d in Device.objects.filter(owner_id=p.owner_id, owner__is_active=True):
            for year, kind, at, end, until in planned(d, p, since):
                if until is not None or end > t:
                    continue
                sent = Notice.objects.filter(device=d, person=p, year=year, kind=other(kind)).first()
                if sent and covered(until, sent.status, sent.lease_until, t):
                    continue
                count += Notice.objects.get_or_create(
                    device=d, person=p, year=year, kind=kind,
                    defaults=dict(status="expired", due_at=at, attempts=0, error="outage"))[1]
    if count:
        log.error("%s reminders expired during the outage and were not sent", count)


def heartbeat(t, starting=False):
    state, _ = WorkerState.objects.get_or_create(pk=1)
    fields = {"beat": t}
    if starting:
        fields["started"] = t
    if state.beat and t - state.beat > GAP:
        gap = int((t - state.beat).total_seconds())
        fields["outages"] = F("outages") + 1
        fields["longest_gap"] = max(state.longest_gap, gap)
        log.warning("worker resumed after %ss without a heartbeat; catching up", gap)
        try:
            record_missed(state.beat, t)
        except Exception as e:
            # Tracing the past must never keep today's reminders from going out.
            log.error("outage not traced: %s", type(e).__name__)
    WorkerState.objects.filter(pk=1).update(**fields)


def tick(starting=False):
    t = now()
    heartbeat(t, starting)
    Person.objects.filter(message_until__lte=t).update(headline="", message="", message_until=None)
    Bucket.objects.filter(minute__lt=int(t.timestamp()) // 60 - 2).delete()
    Session.objects.filter(expire_date__lt=t).delete()
    Notice.objects.filter(year__lt=t.year - 1).delete()
    # Rows written by a previous release after a rollback: sent, but without status.
    # Current rows in "sending" always hold a lease.
    Notice.objects.filter(status="sending", lease_until=None).exclude(delivered=None).update(status="delivered", lease_until=None)
    expire(t)
    beat = t
    for d, p, year, kind, at, end in candidates(t):
        try:
            send(d, p, year, kind)
        except Exception as e:
            log.error("reminder failed person=%s device=%s: %s", p.pk, d.pk, type(e).__name__)
        # Many slow push services in a row are not an outage.
        if (now() - beat).total_seconds() >= TICK:
            beat = now()
            heartbeat(beat)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    starting = True
    while True:
        close_old_connections()
        try:
            tick(starting)
            starting = False
        except Exception as e:
            # Only the type: database errors can quote row values.
            log.error("worker tick failed: %s", type(e).__name__)
        time.sleep(TICK)
