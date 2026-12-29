"""Push worker: sends the reminders of birthdays, ahead of them, of occasions and of holidays.

Every 30 seconds it looks at the dates around today, claims each due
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
from itertools import chain

import wsgi  # noqa: F401  (sets up Django)
from django.contrib.sessions.models import Session
from django.db import close_old_connections
from django.db.models import F, Q
from django.utils.timezone import now
from pywebpush import WebPushException, webpush

from cards import feedback, holidays, senders
from cards.calendar import day_in
from cards.celebrations import having
from cards.early import DAYS
from cards.holidays import Holiday
from cards.models import (Bucket, Device, EarlyNotice, EarlyReminder, HolidayNotice, LeadNotice, Notice,
                          Occasion, OccasionLead, OccasionNotice, Person, WorkerState)
from cards.push import subscription_keys
from cards.reminders import (EARLY, OPEN, TABLES, claim, claimable, closes, covered, next_try, other, plan, receipt,
                             reminders_of, subject)

log = logging.getLogger("sealday.worker")
TICK = 30
# Keeps the topics of the tables apart, their numbers overlap.
TOPIC = {Notice: "", OccasionNotice: "o", EarlyNotice: "e", LeadNotice: "l"}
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
        log.error("reminder skipped %s=%s device=%s: %s", TABLES[type(p)][1], p.pk, d.pk, type(e).__name__)
        return []


def around(t, since=None, days_ahead=0, place="", repeats=False):
    """Filter for dates that can matter now, or up to that many days ahead."""
    # Local or recipient time can trigger a push. Across UTC-12 to UTC+14
    # only yesterday, today and tomorrow can match, including the grace minute
    # and the first hour after New Year's Eve.
    # A rule has no fixed day to look for. plan() works these out.
    days = ~Q(**{place + "rule": ""}) if repeats else Q()
    first = (since or t).astimezone(timezone.utc).date() - timedelta(days=1)
    last = t.astimezone(timezone.utc).date() + timedelta(days=1 + days_ahead)
    for offset in range((last - first).days + 1):
        day = first + timedelta(days=offset)
        days |= Q(**{place + "month": day.month, place + "day": day.day})
        if day.month == 2 and day.day == 28:
            days |= Q(**{place + "month": 2, place + "day": 29})
    return days


def nearby(t, since=None):
    return Person.objects.filter(around(t, since)).select_related("choice").only(
        "id", "owner_id", "name", "day", "month", "zone", "choice__hour", "choice__muted")


def nearby_occasions(t, since=None):
    return Occasion.objects.filter(around(t, since, repeats=True)).exclude(kind__in=holidays.KINDS).select_related(
        "person", "choice")


def candidates(t):
    """Due birthday reminders: (device, person, year, kind, due, end)."""
    return pending(t, nearby(t), Person)


def occasion_candidates(t):
    """The same for other occasions, with the occasion in place of the person."""
    return pending(t, nearby_occasions(t), Occasion)


def early_candidates(t):
    """The same for reminders ahead of a birthday."""
    rows = EarlyReminder.objects.filter(around(t, days_ahead=max(DAYS), place="person__"))
    return pending(t, rows.select_related("person__choice"), EarlyReminder)


def lead_candidates(t):
    """The same for reminders ahead of a personal occasion."""
    rows = OccasionLead.objects.filter(around(t, days_ahead=max(DAYS), place="occasion__", repeats=True))
    return pending(t, rows.select_related("occasion__person", "occasion__choice"), OccasionLead)


def device_holidays(t, since=None):
    """(device, its holidays around t). Pages by device, as pending() does by subject."""
    kinds = holidays.near(since or t, t)
    last = 0
    while kinds:
        devices = list(Device.objects.filter(pk__gt=last, owner__is_active=True).order_by("pk")[:512])
        if not devices:
            return
        owners = {d.owner_id for d in devices}
        cards = Occasion.objects.filter(Q(person__owner__in=owners) | Q(account__in=owners),
                                        kind__in=kinds).select_related("person")
        mine = defaultdict(list)
        for p in holidays.group(cards):
            mine[p.owner_id].append(p)
        for d in devices:
            if mine[d.owner_id]:
                yield d, mine[d.owner_id]
        last = devices[-1].pk


def holiday_candidates(t):
    """Due holidays: (device, holiday, year, kind, due, end), once for all cards."""
    for d, items in device_holidays(t):
        due_now = [(p, *row) for p in items for row in planned(d, p, t) if row[2] <= t < row[3]]
        if not due_now:
            continue
        known = {(n.holiday, n.year): n for n in HolidayNotice.objects.filter(device=d, year__gte=t.year - 1)}
        for p, year, kind, at, end, _ in due_now:
            n = known.get((p.key, year))
            if n is None or claimable(n.status, n.retry_at, n.lease_until, n.due_at, t):
                yield d, p, year, kind, at, end


def every_candidate(t):
    return chain(candidates(t), occasion_candidates(t), holiday_candidates(t), early_candidates(t),
                 lead_candidates(t))


def pending(t, rows, kind_of):
    """Due reminders among these rows.

    Pages by primary key so no server cursor or transaction spans a push.
    The lookup only filters; claim() decides atomically.
    """
    model, field = TABLES[kind_of]
    last = 0
    while True:
        people = list(rows.filter(pk__gt=last).order_by("pk")[:512])
        if not people:
            return
        devices = defaultdict(list)
        for device in Device.objects.filter(owner_id__in={p.owner_id for p in people},
                                            owner__is_active=True):
            devices[device.owner_id].append(device)
        previous = {(row[0], row[1], row[2], row[3]): row[4:]
                    for row in model.objects.filter(
                        **{field + "_id__in": [p.pk for p in people]}, year__gte=t.year - 1
                    ).values_list(field + "_id", "device_id", "year", "kind",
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


def topic(n, p):
    """Lets the push service replace a stored copy instead of queuing two."""
    if isinstance(p, Holiday):
        return f"sealdayg{p.key}{n.year}"
    return f"sealday{TOPIC[type(n)]}{n.pk}"


def payload(n, p, d, again, end):
    # "x" lets the service worker drop a push that arrives after the card expired.
    # An occasion without a person has "0" there. Service workers want a number
    # and go by "o" for every occasion.
    # A holiday counts as the first of its cards there.
    single = p.cards[0] if isinstance(p, Holiday) else p.occasion if isinstance(p, OccasionLead) else p
    person = single if isinstance(single, Person) else single.person
    data = {"id": str(person.pk if person else 0), "y": n.year, "k": n.kind, "r": receipt(n), "x": int(end.timestamp())}
    if isinstance(p, (Occasion, OccasionLead)):
        data["o"] = str(single.pk)
    if isinstance(p, Holiday):
        # One notification for all cards of that day, so no name. Only a lone
        # card for a day like Mother's Day is about one person.
        data.update(o=str(single.pk), w=p.kind, g=1, h=p.key, n=len(p.cards))
        if len(p.cards) == 1 and p.kind in having("single") and d.keys.get("showName") is True:
            data["name"] = single.name
        return finished(data, again)
    if isinstance(p, EARLY):
        # The date, not "in 7 days": the push may arrive later than planned.
        data["e"] = day_in(p, n.year).isoformat()
    if d.keys.get("showName") is True:
        data["name"] = single.name if isinstance(single, Occasion) else person.name
        if isinstance(single, Occasion):
            # What the occasion is about is as private as the name.
            data["w"] = single.kind
            if single.label:
                data["l"] = single.label
    return finished(data, again)


def finished(data, again):
    if again:
        data["a"] = 1
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def finish(n, **fields):
    """Record the outcome of the attempt this worker claimed, unless it lost the lease."""
    return type(n).objects.filter(pk=n.pk, status="sending", attempts=n.attempts).update(
        lease_until=None, **fields)


def current(d, p, year, kind, t):
    """Device, person, due time and expiry as saved right now, or None.

    A long tick works on rows read minutes ago. Settings changed, a device
    switched off or a person deleted in the meantime must still count.
    """
    d = Device.objects.filter(pk=d.pk, owner__is_active=True).first()
    if isinstance(p, Holiday):
        p = holidays.find(p.owner_id, p.key)
    else:
        related = {Person: ["choice"], Occasion: ["person", "choice"], EarlyReminder: ["person__choice"],
                   OccasionLead: ["occasion__person", "occasion__choice"]}
        p = type(p).objects.filter(pk=p.pk).select_related(*related[type(p)]).first()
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
            headers={"Urgency": "high", "Topic": topic(n, p)},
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
    log.info("push handed over %s=%s attempt=%s delay=%ss", type(n)._meta.model_name,
             n.pk, n.attempts, max(0, int((handed - (n.due_at or at)).total_seconds())))


def failed(n, t, end, error, code=None, headers=None):
    at, final = next_try(n.attempts, t, end, code, headers)
    if at:
        finish(n, status="retry", retry_at=at, error=error)
        log.warning("push attempt failed %s=%s attempt=%s error=%s next=%s", type(n)._meta.model_name,
                    n.pk, n.attempts, error, at.isoformat())
    else:
        finish(n, status=final, error=error)
        log.warning("push %s %s=%s attempt=%s error=%s", final, type(n)._meta.model_name,
                    n.pk, n.attempts, error)


def expire(t):
    """Open reminders whose day is over are never sent."""
    birthdays = Notice.objects.filter(status__in=OPEN).select_related("person").only(
        "pk", "status", "year", "person__day", "person__month", "person__zone")
    occasions = OccasionNotice.objects.filter(status__in=OPEN).select_related("occasion__person")
    ahead = EarlyNotice.objects.filter(status__in=OPEN).select_related("early__person")
    leads = LeadNotice.objects.filter(status__in=OPEN).select_related("lead__occasion__person")
    shared = HolidayNotice.objects.filter(status__in=OPEN).select_related("device")
    for n in chain(birthdays, occasions, shared, ahead, leads):
        try:
            p = subject(n)
            if p is None:  # Every card of that holiday was deleted.
                rows = HolidayNotice.objects.filter(pk=n.pk, status=n.status)
                if n.delivered:
                    rows.update(status="delivered", lease_until=None, retry_at=None)
                else:
                    rows.delete()
                continue
            over = t >= closes(p, n.year)
        except Exception as e:
            log.error("expiry not readable %s=%s: %s", type(n)._meta.model_name, n.pk, type(e).__name__)
            continue
        if over:
            type(n).objects.filter(pk=n.pk, status=n.status).update(status="expired", lease_until=None)


def record_missed(since, t):
    """Leave a trace of reminders whose card came and went during an outage.

    Nothing is sent for them. Without a row they would vanish unnoticed. That
    includes reminders already due at the last heartbeat: it is written before
    sending, so a crash right after it leaves them unsent.
    """
    since = max(since, t - LOOKBACK)
    count = 0
    for p in chain(nearby(t, since), nearby_occasions(t, since)):
        model, field = TABLES[type(p)]
        for d in Device.objects.filter(owner_id=p.owner_id, owner__is_active=True):
            for year, kind, at, end, until in planned(d, p, since):
                if until is not None or end > t:
                    continue
                sent = reminders_of(d, p).filter(year=year, kind=other(kind)).first()
                if sent and covered(until, sent.status, sent.lease_until, t):
                    continue
                count += model.objects.get_or_create(
                    device=d, **{field: p}, year=year, kind=kind,
                    defaults=dict(status="expired", due_at=at, attempts=0, error="outage"))[1]
    for d, items in device_holidays(t, since):
        for p in items:
            for year, kind, at, end, _ in planned(d, p, since):
                if end <= t:
                    count += HolidayNotice.objects.get_or_create(
                        device=d, holiday=p.key, year=year,
                        defaults=dict(kind=kind, status="expired", due_at=at, attempts=0, error="outage"))[1]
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
    if starting:
        # Before anything else: what the previous release sent must not go out again.
        holidays.adopt(t)
    heartbeat(t, starting)
    Person.objects.filter(message_until__lte=t).update(headline="", message="", signature="", message_until=None)
    Occasion.objects.filter(message_until__lte=t).update(
        headline="", message="", closing="", signature="", message_until=None)
    # A previous release, after a rollback, clears the text but does not know the signature.
    for model in (Person, Occasion):
        model.objects.filter(message_until=None).exclude(signature="").update(signature="")
    senders.forget()
    Bucket.objects.filter(minute__lt=int(t.timestamp()) // 60 - 2).delete()
    Session.objects.filter(expire_date__lt=t).delete()
    feedback.tidy(t)
    for model, _ in TABLES.values():
        model.objects.filter(year__lt=t.year - 1).delete()
    # Rows written by a previous release after a rollback: sent, but without status.
    # Current rows in "sending" always hold a lease.
    Notice.objects.filter(status="sending", lease_until=None).exclude(delivered=None).update(status="delivered", lease_until=None)
    expire(t)
    beat = t
    for d, p, year, kind, at, end in every_candidate(t):
        try:
            send(d, p, year, kind)
        except Exception as e:
            log.error("reminder failed %s=%s device=%s: %s", TABLES[type(p)][1], p.pk, d.pk, type(e).__name__)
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
