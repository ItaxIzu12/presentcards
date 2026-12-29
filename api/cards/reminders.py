"""When reminders are due, and the lifecycle of one reminder (Notice).

The worker and the API share these rules, so the reminders tab shows exactly
what the worker will do. Times are aware datetimes; a card is valid from
00:00 on the birthday until 00:01 the next day in the person's time zone. The
windows of other occasions are decided in calendar.py.
"""
import re
import secrets
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from zoneinfo import ZoneInfo

from django.db import IntegrityError, transaction
from django.utils.crypto import salted_hmac

from . import holidays
from .calendar import ahead, day_in, happens, latest_hour, window
from .holidays import Holiday
from .models import (EarlyNotice, EarlyReminder, HolidayNotice, LeadNotice, Notice, Occasion, OccasionLead,
                     OccasionNotice, Person)

# A claimed reminder is resent if its worker has not finished after this long.
LEASE = timedelta(minutes=2)
# Without a heartbeat for this long the worker counts as down.
SENDER_LIMIT = timedelta(minutes=5)
# Waits before attempts 2 to 6. Retry-After can only make a wait longer.
BACKOFF = (30, 120, 480, 1800, 3600)
MAX_ATTEMPTS = len(BACKOFF) + 1
OPEN = ("scheduled", "sending", "retry")
# Reminders of a birthday, of a personal occasion, of a public holiday and
# ahead of a birthday or occasion have their own tables. Everything below takes
# a Person, an Occasion, a Holiday, an EarlyReminder or an OccasionLead as "p".
TABLES = {Person: (Notice, "person"), Occasion: (OccasionNotice, "occasion"),
          Holiday: (HolidayNotice, "holiday"), EarlyReminder: (EarlyNotice, "early"),
          OccasionLead: (LeadNotice, "lead")}
EARLY = (EarlyReminder, OccasionLead)
TABLES_BY_NOTICE = dict(TABLES.values())
# What plan() needs to know, to read a reminder and its subject in one query.
BEHIND = {Notice: ["person__choice"], OccasionNotice: ["occasion__person", "occasion__choice"],
          HolidayNotice: ["device"], EarlyNotice: ["early__person__choice"],
          LeadNotice: ["lead__occasion__person", "lead__occasion__choice"]}
# The first service worker that words each kind correctly. Older ones would
# announce a birthday today.
WORKER = {Occasion: 2, Holiday: 2, EarlyReminder: 3, OccasionLead: 4}
# A reminder ahead of the birthday is created only this long after its time.
# So choosing it late does not send one at once.
EARLY_LIMIT = timedelta(days=1)
# Status codes after which the same request may succeed later.
TEMPORARY = (408, 425, 429)


def subjects(user):
    """Everything this account can be reminded of."""
    return [*Person.objects.filter(owner=user).select_related("choice"),
            *Occasion.of(user).exclude(kind__in=holidays.KINDS).select_related("choice"),
            *holidays.of(user),
            *EarlyReminder.objects.filter(person__owner=user).select_related("person__choice"),
            *OccasionLead.objects.filter(occasion__in=Occasion.of(user)).select_related(
                "occasion__person", "occasion__choice")]


def describe(p):
    """How the API names a subject; a birthday is just the person.

    An occasion for a recipient of its own has no person: null.
    """
    if isinstance(p, Occasion):
        return dict(person=p.person_id, occasion=p.pk)
    if isinstance(p, Holiday):
        # Pages from before the grouping go by "occasion": the first card.
        return dict(person=p.cards[0].person_id, occasion=p.cards[0].pk, holiday=p.key, cards=len(p.cards))
    if isinstance(p, EarlyReminder):
        return dict(person=p.person_id, early=p.days)
    if isinstance(p, OccasionLead):
        return dict(person=p.person_id, occasion=p.occasion_id, early=p.days)
    return dict(person=p.pk)


def subject(n):
    """The person, occasion, holiday or early reminder a notice belongs to.

    None for a holiday without any card left.
    """
    if isinstance(n, HolidayNotice):
        return holidays.find(n.device.owner_id, n.holiday)
    return getattr(n, next(field for model, field in TABLES.values() if type(n) is model))


def day_of(p, year):
    """Start and end of the time in which a reminder of that day may arrive."""
    return holidays.span(p, year) if isinstance(p, Holiday) else window(p, year)


def closes(p, year):
    """When a reminder is no longer worth showing."""
    return ahead(p, year, p.days)[1] if isinstance(p, EARLY) else day_of(p, year)[1]


def row_of(p):
    """The column that says what a reminder is about: {"person": p}, {"holiday": "christmas"}."""
    return {TABLES[type(p)][1]: p.key if isinstance(p, Holiday) else p}


def reminders_of(d, p):
    return TABLES[type(p)][0].objects.filter(device=d, **row_of(p))


def existing(d, items, **where):
    """This device's reminders as {(subject, year, kind): reminder}."""
    found = {}
    for kind_of, (model, field) in TABLES.items():
        by_pk = {p.pk: p for p in items if type(p) is kind_of}
        if by_pk:
            column = field if kind_of is Holiday else field + "_id"
            for n in model.objects.filter(device=d, **{column + "__in": list(by_pk)}, **where):
                found[(by_pk[getattr(n, column)], n.year, n.kind)] = n
    return found


def understands(d, kind_of):
    """Whether the service worker of this device words such reminders correctly."""
    if kind_of not in WORKER:
        return True  # Every version knows birthdays.
    version = d.keys.get("sw")
    return type(version) is int and version >= WORKER[kind_of]


def choice(p):
    """What this entry has of its own: (hour or None, whether its day is silent)."""
    if isinstance(p, (Person, Occasion)) and getattr(p, "kind", None) not in holidays.KINDS:
        own = p
    elif isinstance(p, EARLY):
        own = p.person if isinstance(p, EarlyReminder) else p.occasion
    else:
        return None, False
    row = getattr(own, "choice", None)
    return (row.hour, row.muted and own is p) if row else (None, False)


def plan(d, p, t):
    """The reminders device d gets for p, until they are no longer worth showing.

    Yields (year, kind, due, end, until). "until" closes the window in which a
    reminder is first created (the second, recipient-time reminder of the
    smart mode is only worth sending within an hour); None means it may be
    caught up until the card expires.
    """
    if not understands(d, type(p)):
        return
    if isinstance(p, Holiday):
        yield from plan_holiday(d, p, t)
        return
    hour, muted = choice(p)
    if muted:
        return
    hour = d.hour if hour is None else hour
    local = t.astimezone(ZoneInfo(d.zone))
    for year in range(local.year - 1, local.year + 2):
        if not happens(p, year):
            continue
        if isinstance(p, EARLY):
            # Always at the hour here: it is about the owner's preparation.
            day, end = ahead(p, year, p.days)
            if t < end:
                due = (datetime.combine(day, datetime.min.time(), ZoneInfo(d.zone))
                       .replace(hour=hour).astimezone(timezone.utc))
                yield year, "early", due, end, due + EARLY_LIMIT
            continue
        start, end = window(p, year)
        if t >= end:
            continue
        # Far enough east the card is over before the chosen hour here (20:00
        # in Berlin for someone in Shanghai). Then the same hour on the last
        # day that still falls within the card's 24 hours counts.
        day, latest = start.date(), latest_hour(p, year)
        while True:
            mine = (
                datetime.combine(day, datetime.min.time(), ZoneInfo(d.zone))
                .replace(hour=hour)
                .astimezone(timezone.utc)
            )
            if mine < latest:
                break
            day -= timedelta(days=1)
        theirs = start.replace(hour=8 if d.mode == "smart" else hour).astimezone(timezone.utc)
        if d.mode != "recipient":
            yield year, "local", mine, end, None
        if d.mode == "recipient":
            yield year, "recipient", theirs, end, None
        elif d.mode == "smart" and theirs > mine + timedelta(hours=1):
            yield year, "recipient", theirs, end, theirs + timedelta(hours=1)


def plan_holiday(d, p, t):
    """plan() for all cards of a holiday together: one reminder a year."""
    years = {}
    for o in p.cards:
        for year, _, due, _, until in plan(d, o, t):
            years.setdefault(year, []).append((o, due, until is not None))
    for year, rows in sorted(years.items()):
        yield year, "holiday", holidays.moment(rows, year), holidays.span(p, year)[1], None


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
    model = TABLES[type(p)][0]
    try:
        with transaction.atomic():
            n = model.objects.create(device=d, **row_of(p), year=year, kind=kind, status="sending",
                                     due_at=due, lease_until=t + LEASE, attempts=1)
            return n, None
    except IntegrityError:
        pass
    n = reminders_of(d, p).filter(year=year, kind=kind).first()
    if not n or not claimable(n.status, n.retry_at, n.lease_until, n.due_at, t):
        return None
    previous = n.status
    taken = model.objects.filter(pk=n.pk, status=n.status, attempts=n.attempts).update(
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

    Each table signs for its own purpose, because their numbers overlap.

    It is bound to the planned time, so a late confirmation of an earlier push
    never counts for a reminder that was planned again.
    """
    due = n.due_at.astimezone(timezone.utc).isoformat() if n.due_at else ""
    purpose = {Notice: "push-receipt", OccasionNotice: "push-receipt-occasion",
               HolidayNotice: "push-receipt-holiday", EarlyNotice: "push-receipt-early",
               LeadNotice: "push-receipt-lead"}[type(n)]
    sig = salted_hmac(purpose, f"{n.pk}:{due}", algorithm="sha256").hexdigest()[:32]
    return f"{n.pk}.{sig}"


def check_receipt(value):
    """The notice behind a valid receipt token, or None."""
    if not isinstance(value, str) or not re.fullmatch(r"[1-9]\d{0,17}\.[0-9a-f]{32}", value):
        return None
    for model, _ in TABLES.values():
        n = model.objects.filter(pk=int(value.split(".")[0])).first()
        if n and secrets.compare_digest(receipt(n), value):
            return n
    return None


def confirm(n, t):
    """Record that the device got this push.

    A confirmation also proves the handover when Sealday never saw the push
    service's answer (timeout or crash), so no further attempt is made.
    """
    rows = type(n).objects.filter(pk=n.pk)
    rows.filter(status__in=("sending", "retry", "failed", "expired")).update(
        status="delivered", delivered=t, lease_until=None, retry_at=None, error="")
    rows.filter(status="delivered", received=None).update(received=t)


def active(p, t):
    """The year of the birthday or occasion that is today, or None.

    An early reminder is never about today.
    """
    if isinstance(p, EARLY):
        return None
    for year in (t.year - 1, t.year, t.year + 1):
        if not happens(p.cards[0] if isinstance(p, Holiday) else p, year):
            continue
        start, end = day_of(p, year)
        if start <= t < end:
            return year
    return None


def today(d, items, t):
    """Status of this device's reminders for every birthday and occasion right now."""
    rows = []
    listed = set()
    current = {p: year for p in items if (year := active(p, t))}
    notices = existing(d, current)
    for p, year in current.items():
        for y, kind, due, end, until in plan(d, p, t):
            if y != year:
                continue
            n = notices.get((p, y, kind))
            if not n:
                sent = notices.get((p, y, other(kind)))
                if sent and covered(until, sent.status, sent.lease_until, t):
                    n, kind = sent, sent.kind
            if (p, kind) in listed:
                continue
            listed.add((p, kind))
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
                **describe(p), kind=kind, status=status, dueAt=due.isoformat(),
                expires=end.isoformat(),
                deliveredAt=n.delivered.isoformat() if n and n.delivered else None,
                receivedAt=n.received.isoformat() if n and n.received else None,
                retryAt=n.retry_at.isoformat() if n and n.retry_at else None,
                attempts=n.attempts if n else 0,
                error=n.error if n else "",
            ))
    return rows


def reschedule(d, items, t):
    """Plan today's reminders on device d again, at the chosen time or now.

    Only reminders that are finished (handed over, failed or skipped) are
    planned again; open ones keep their schedule. Expired cards get nothing.
    Returns how many reminders were planned.
    """
    count = 0
    for p in items:
        model = TABLES[type(p)][0]
        mine = reminders_of(d, p)
        year = active(p, t)
        if not year:
            continue
        for y, kind, due, end, until in plan(d, p, t):
            if y != year or t >= end:
                continue
            if until is not None and t >= until:
                continue  # The smart mode's second reminder is only useful within its hour.
            n = mine.filter(year=y, kind=kind).first()
            at = max(due, t)
            if n is None:
                sent = mine.filter(year=y, kind=other(kind)).first()
                if sent and covered(until, sent.status, sent.lease_until, t):
                    # Sent under the previous time zone rule; asked for again.
                    count += model.objects.get_or_create(
                        device=d, **row_of(p), year=y, kind=kind,
                        defaults=dict(status="scheduled", due_at=at, attempts=0))[1]
                continue
            if n.status in OPEN:
                # Not sent yet: the worker sends it at the chosen time anyway.
                continue
            count += mine.filter(pk=n.pk, status=n.status, attempts=n.attempts).update(
                status="scheduled", due_at=at, attempts=0, retry_at=None, lease_until=None, error="",
                received=None)
    return count


def replan(d, t, items=None):
    """After a change of hour, mode or time zone: move reminders not sent yet.

    With "items" only theirs: someone chose another hour for one entry.
    A reminder waiting for a retry moves too if its new time is still ahead.
    Open reminders of a rule that no longer applies are dropped; the new rule
    creates its own. What had passed when the device signed up is looked at
    again: a later hour may still be ahead.
    """
    def rows(**where):
        for model, related in BEHIND.items():
            found = model.objects.filter(device=d, **where)
            if items is not None:
                field = TABLES_BY_NOTICE[model]
                found = found.filter(**{field + "__in": [
                    p.pk for p in items if TABLES[type(p)][0] is model]})
            yield from found.select_related(*related)

    again = []
    for n in rows(status="passed"):
        # A silent day keeps the mark, or it would be sent on switching it on.
        if (p := subject(n)) and not choice(p)[1]:
            again.append(p)
            type(n).objects.filter(pk=n.pk, status="passed").delete()
    begin(d, again, t)
    for n in rows(status__in=("scheduled", "retry")):
        p = subject(n)
        if not p:
            continue  # No card left; the worker clears the reminder.
        mine = type(n).objects.filter(pk=n.pk, status=n.status, attempts=n.attempts)
        if choice(p)[1]:
            # Nobody wants this one. What was sent before still counts as sent.
            if n.delivered:
                mine.update(status="delivered", retry_at=None, lease_until=None)
            else:
                mine.delete()
            continue
        planned = {kind: due for y, kind, due, end, until in plan(d, p, t) if y == n.year}
        if not planned:
            continue  # The card has expired; the worker closes the reminder.
        due = planned.get(n.kind)
        if due is None:
            mine.delete()
        elif n.status == "scheduled":
            mine.update(due_at=max(due, t))
        elif due > t:
            mine.update(status="scheduled", due_at=due, attempts=0, retry_at=None, error="")


def begin(d, items, t):
    """A device has just signed up: no push for what was due before.

    Whoever switches reminders off and on again would get the same ones twice,
    as the old device and its history are gone. And with the app open, nobody
    needs to be told what day it is. They can still be asked for, and whatever
    is entered from now on counts as usual.
    """
    for p in items:
        for year, kind, due, end, _ in plan(d, p, t):
            if due <= t < end:
                key = dict(device=d, **row_of(p), year=year)
                fields = dict(status="passed", due_at=due, attempts=0)
                # A holiday has one row whatever its kind, see HolidayNotice.
                (fields if isinstance(p, Holiday) else key)["kind"] = kind
                TABLES[type(p)][0].objects.get_or_create(**key, defaults=fields)


def day_key(p):
    """The date of a birthday or an occasion as moved() wants it: "0315".

    One that moves every year is known by its rule: "3sat07", "easter+1" as "e+1".
    """
    if rule := getattr(p, "rule", ""):
        if rule.startswith("easter"):
            return "e" + rule[6:]
        number, weekday = rule.split("-")
        return f"{number[0]}{weekday}{p.month:02}"
    return f"{p.month:02}{p.day:02}"


def moved(rows, before, after):
    """The date behind these reminders has changed from one day key to another.

    What was sent for the old date must not block the new one, but has to be
    known if the date comes back: correcting a mistake is no reason to remind
    twice. So it is set aside as "local@0315", which nothing else looks for.
    """
    rows.exclude(status="delivered").delete()
    if before == after:
        return
    for n in rows.exclude(kind__contains="@"):
        rows.filter(pk=n.pk).update(kind=f"{n.kind}@{before}")
    for n in rows.filter(kind__endswith="@" + after):
        rows.filter(pk=n.pk).update(kind=n.kind.split("@")[0])


def upcoming(d, items, t):
    """The next reminder this device will get, or None."""
    notices = existing(d, items, year__gte=t.year - 1)
    best = None
    for p in items:
        for y, kind, due, end, until in plan(d, p, t):
            n = notices.get((p, y, kind))
            sent = notices.get((p, y, other(kind)))
            if n:
                if n.status != "scheduled":
                    continue
                due = n.due_at or due
            elif sent and covered(until, sent.status, sent.lease_until, t):
                continue
            if due > t and (best is None or due < best[0]):
                best = due, p, kind, y
    if not best:
        return None
    due, p, kind, y = best
    data = dict(**describe(p), kind=kind, at=due.isoformat())
    if isinstance(p, EARLY):
        data["date"] = day_in(p, y).isoformat()
    return data


def missed(d, t):
    """Birthdays and occasions of last week this device was never reminded of."""
    rows, sent = {}, set()
    recent = dict(device=d, due_at__gte=t - timedelta(days=7))
    aside = dict(kind__contains="@")  # for a date that no longer counts, see moved()
    for n in [*Notice.objects.filter(**recent).exclude(**aside).select_related("person").order_by("due_at"),
              *OccasionNotice.objects.filter(**recent).exclude(occasion__kind__in=holidays.KINDS).exclude(**aside)
              .select_related("occasion__person").order_by("due_at"),
              *HolidayNotice.objects.filter(**recent).select_related("device").order_by("due_at")]:
        p = subject(n)
        if not p:
            continue
        key = p, n.year
        if n.delivered:
            # Handed over at least once, even if a repeat failed later.
            sent.add(key)
        elif n.status in ("failed", "expired"):
            if t >= day_of(p, n.year)[1]:
                day = day_in(p.cards[0] if isinstance(p, Holiday) else p, n.year)
                rows[key] = dict(**describe(p), date=day.isoformat())
    return [row for key, row in rows.items() if key not in sent]
