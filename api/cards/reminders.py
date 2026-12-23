"""When reminders are due, and the lifecycle of one reminder (Notice).

The worker and the API share these rules, so the reminders tab shows exactly
what the worker will do. Times are aware datetimes; a card is valid from
00:00 on the birthday until 00:01 the next day in the person's time zone.
"""
import re
import secrets
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from zoneinfo import ZoneInfo

from django.db import IntegrityError, transaction
from django.utils.crypto import salted_hmac

from .calendar import window
from .models import Notice

# A claimed reminder is resent if its worker has not finished after this long.
LEASE = timedelta(minutes=2)
# Without a heartbeat for this long the worker counts as down.
SENDER_LIMIT = timedelta(minutes=5)
# Waits before attempts 2 to 6. Retry-After can only make a wait longer.
BACKOFF = (30, 120, 480, 1800, 3600)
MAX_ATTEMPTS = len(BACKOFF) + 1
OPEN = ("scheduled", "sending", "retry")
# Status codes after which the same request may succeed later.
TEMPORARY = (408, 425, 429)


def plan(d, p, t):
    """The reminders device d gets for person p while their card is valid.

    Yields (year, kind, due, end, until). "until" closes the window in which a
    reminder is first created (the second, recipient-time reminder of the
    smart mode is only worth sending within an hour); None means it may be
    caught up until the card expires.
    """
    local = t.astimezone(ZoneInfo(d.zone))
    for year in range(local.year - 1, local.year + 2):
        start, end = window(p, year)
        if t >= end:
            continue
        # Far enough east the card is over before the chosen hour here (20:00
        # in Berlin for someone in Shanghai). Then the same hour on the last
        # day that still falls within the card's 24 hours counts.
        day = start.date()
        while True:
            mine = (
                datetime.combine(day, datetime.min.time(), ZoneInfo(d.zone))
                .replace(hour=d.hour)
                .astimezone(timezone.utc)
            )
            if mine < end:
                break
            day -= timedelta(days=1)
        theirs = start.replace(hour=8 if d.mode == "smart" else d.hour).astimezone(timezone.utc)
        if d.mode != "recipient":
            yield year, "local", mine, end, None
        if d.mode == "recipient":
            yield year, "recipient", theirs, end, None
        elif d.mode == "smart" and theirs > mine + timedelta(hours=1):
            yield year, "recipient", theirs, end, theirs + timedelta(hours=1)


def other(kind):
    return "local" if kind == "recipient" else "recipient"


def covered(until, status, lease_until, t):
    """Whether the main reminder already went out under the other time zone rule.

    Switching the mode after the handover must not send the same reminder
    twice. "until" marks the smart mode's second reminder, which is extra.
    """
    if until is not None:
        return False
    return status == "delivered" or (
        status == "sending" and lease_until is not None and lease_until > t)


def claimable(status, retry_at, lease_until, due_at, t):
    """Whether an existing reminder may be (re)sent now."""
    if status == "retry":
        return retry_at is not None and retry_at <= t
    if status == "sending":
        # A worker claimed it and stopped before finishing (crash or restart).
        return lease_until is None or lease_until <= t
    if status == "scheduled":
        return due_at is None or due_at <= t
    return False


def claim(d, p, year, kind, due, t):
    """Atomically take one reminder for sending, or None if another worker has it.

    Returns (notice, previous status). A new reminder is created already
    claimed; an existing one is taken with a compare-and-set on status and
    attempts, so two workers never send the same attempt.
    """
    try:
        with transaction.atomic():
            n = Notice.objects.create(device=d, person=p, year=year, kind=kind, status="sending",
                                      due_at=due, lease_until=t + LEASE, attempts=1)
            return n, None
    except IntegrityError:
        pass
    n = Notice.objects.filter(device=d, person=p, year=year, kind=kind).first()
    if not n or not claimable(n.status, n.retry_at, n.lease_until, n.due_at, t):
        return None
    previous = n.status
    taken = Notice.objects.filter(pk=n.pk, status=n.status, attempts=n.attempts).update(
        status="sending", lease_until=t + LEASE, attempts=n.attempts + 1, retry_at=None)
    if not taken:
        return None
    n.status, n.lease_until, n.attempts, n.retry_at = "sending", t + LEASE, n.attempts + 1, None
    return n, previous


def retry_after(value, t):
    """Seconds from a Retry-After header (seconds or HTTP date), or None."""
    if not isinstance(value, str):
        return None
    value = value.strip()
    if value.isdigit():
        return min(int(value), 86400) if len(value) <= 6 else 86400
    try:
        when = parsedate_to_datetime(value)
    except (TypeError, ValueError, IndexError):
        return None
    if when is None or when.tzinfo is None:
        return None
    return max(0, min(86400, int((when - t).total_seconds())))


def next_try(attempts, t, end, status=None, headers=None):
    """When to try again after a failed attempt: (time, None) or (None, final status)."""
    if status is not None and status < 500 and status not in TEMPORARY:
        return None, "failed"
    if attempts >= MAX_ATTEMPTS:
        return None, "failed"
    delay = BACKOFF[attempts - 1]
    wait = retry_after(headers.get("Retry-After") if headers is not None else None, t)
    if wait:
        delay = max(delay, wait)
    at = t + timedelta(seconds=delay)
    if at >= end:
        return None, "expired"
    return at, None


def receipt(n):
    """A token that lets only this push confirm its own arrival.

    It is bound to the planned time, so a late confirmation of an earlier push
    never counts for a reminder that was planned again.
    """
    due = n.due_at.astimezone(timezone.utc).isoformat() if n.due_at else ""
    sig = salted_hmac("push-receipt", f"{n.pk}:{due}", algorithm="sha256").hexdigest()[:32]
    return f"{n.pk}.{sig}"


def check_receipt(value):
    """The notice behind a valid receipt token, or None."""
    if not isinstance(value, str) or not re.fullmatch(r"[1-9]\d{0,17}\.[0-9a-f]{32}", value):
        return None
    n = Notice.objects.filter(pk=int(value.split(".")[0])).first()
    return n if n and secrets.compare_digest(receipt(n), value) else None


def confirm(n, t):
    """Record that the device got this push.

    A confirmation also proves the handover when Sealday never saw the push
    service's answer (timeout or crash), so no further attempt is made.
    """
    Notice.objects.filter(pk=n.pk, status__in=("sending", "retry", "failed", "expired")).update(
        status="delivered", delivered=t, lease_until=None, retry_at=None, error="")
    Notice.objects.filter(pk=n.pk, status="delivered", received=None).update(received=t)


def active(p, t):
    """The occurrence year whose card is valid right now, or None."""
    for year in (t.year - 1, t.year, t.year + 1):
        start, end = window(p, year)
        if start <= t < end:
            return year
    return None


def today(d, people, t):
    """Status of this device's reminders for every card valid right now."""
    rows = []
    listed = set()
    current = {p.pk: active(p, t) for p in people}
    notices = {(n.person_id, n.year, n.kind): n for n in Notice.objects.filter(
        device=d, person_id__in=[pk for pk, y in current.items() if y])}
    for p in people:
        year = current[p.pk]
        if not year:
            continue
        for y, kind, due, end, until in plan(d, p, t):
            if y != year:
                continue
            n = notices.get((p.pk, y, kind))
            if not n:
                sent = notices.get((p.pk, y, other(kind)))
                if sent and covered(until, sent.status, sent.lease_until, t):
                    n, kind = sent, sent.kind
            if (p.pk, kind) in listed:
                continue
            listed.add((p.pk, kind))
            if n:
                status = n.status
                due = n.due_at or due
            elif due > t:
                status = "planned"
            elif until is not None and t >= until:
                status = "skipped"
            else:
                status = "due"
            rows.append(dict(
                person=p.pk, kind=kind, status=status, dueAt=due.isoformat(),
                expires=end.isoformat(),
                deliveredAt=n.delivered.isoformat() if n and n.delivered else None,
                receivedAt=n.received.isoformat() if n and n.received else None,
                retryAt=n.retry_at.isoformat() if n and n.retry_at else None,
                attempts=n.attempts if n else 0,
                error=n.error if n else "",
            ))
    return rows


def reschedule(d, people, t):
    """Plan today's reminders on device d again, at the chosen time or now.

    Only reminders that are finished (handed over, failed or skipped) are
    planned again; open ones keep their schedule. Expired cards get nothing.
    Returns how many reminders were planned.
    """
    count = 0
    for p in people:
        year = active(p, t)
        if not year:
            continue
        for y, kind, due, end, until in plan(d, p, t):
            if y != year or t >= end:
                continue
            if until is not None and t >= until:
                continue  # The smart mode's second reminder is only useful within its hour.
            n = Notice.objects.filter(device=d, person=p, year=y, kind=kind).first()
            at = max(due, t)
            if n is None:
                sent = Notice.objects.filter(device=d, person=p, year=y, kind=other(kind)).first()
                if sent and covered(until, sent.status, sent.lease_until, t):
                    # Sent under the previous time zone rule; asked for again.
                    count += Notice.objects.get_or_create(
                        device=d, person=p, year=y, kind=kind,
                        defaults=dict(status="scheduled", due_at=at, attempts=0))[1]
                continue
            if n.status in OPEN:
                # Not sent yet: the worker sends it at the chosen time anyway.
                continue
            count += Notice.objects.filter(pk=n.pk, status=n.status, attempts=n.attempts).update(
                status="scheduled", due_at=at, attempts=0, retry_at=None, lease_until=None, error="",
                received=None)
    return count


def replan(d, t):
    """After a change of hour, mode or time zone: move reminders not sent yet.

    A reminder waiting for a retry moves too if its new time is still ahead.
    Open reminders of a rule that no longer applies are dropped; the new rule
    creates its own.
    """
    for n in Notice.objects.filter(device=d, status__in=("scheduled", "retry")).select_related("person"):
        planned = {kind: due for y, kind, due, end, until in plan(d, n.person, t) if y == n.year}
        if not planned:
            continue  # The card has expired; the worker closes the reminder.
        mine = Notice.objects.filter(pk=n.pk, status=n.status, attempts=n.attempts)
        due = planned.get(n.kind)
        if due is None:
            mine.delete()
        elif n.status == "scheduled":
            mine.update(due_at=max(due, t))
        elif due > t:
            mine.update(status="scheduled", due_at=due, attempts=0, retry_at=None, error="")


def upcoming(d, people, t):
    """The next reminder this device will get, or None."""
    notices = {(n.person_id, n.year, n.kind): n
               for n in Notice.objects.filter(device=d, year__gte=t.year - 1)}
    best = None
    for p in people:
        for y, kind, due, end, until in plan(d, p, t):
            n = notices.get((p.pk, y, kind))
            sent = notices.get((p.pk, y, other(kind)))
            if n:
                if n.status != "scheduled":
                    continue
                due = n.due_at or due
            elif sent and covered(until, sent.status, sent.lease_until, t):
                continue
            if due > t and (best is None or due < best[0]):
                best = due, p, kind
    if not best:
        return None
    due, p, kind = best
    return dict(person=p.pk, kind=kind, at=due.isoformat())


def missed(d, t):
    """People this device was never reminded of last week; their card is over."""
    rows, sent = {}, set()
    for n in Notice.objects.filter(device=d, due_at__gte=t - timedelta(days=7)
                                   ).select_related("person").order_by("due_at"):
        key = n.person_id, n.year
        if n.delivered:
            # Handed over at least once, even if a repeat failed later.
            sent.add(key)
        elif n.status in ("failed", "expired"):
            start, end = window(n.person, n.year)
            if t >= end:
                rows[key] = dict(person=n.person_id, date=start.date().isoformat())
    return [row for key, row in rows.items() if key not in sent]
