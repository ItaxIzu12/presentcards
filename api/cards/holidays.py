"""One reminder per public holiday, however many cards there are for it.

Everyone has Christmas on the same day, so ten Christmas cards are one event
and not ten. A Holiday stands for all cards an account has for one holiday and
takes the place of a single occasion in reminders.py. HolidayNotice allows one
row per device, holiday and year, and the database enforces that. So opening
the app, a restart, a second worker or another card cannot cause a second push.

Birthdays and personal occasions are never grouped, not even if they have the
same date and label.
"""
from dataclasses import dataclass, field
from datetime import timedelta
from itertools import groupby
from types import SimpleNamespace

from .calendar import card_window, day_in, happens, window
from .celebrations import CELEBRATIONS, SHARED as KINDS
from .models import HolidayNotice, Occasion, OccasionNotice


def key_of(o):
    """"christmas". Father's Day is on another day in another country: "fathersday-at"."""
    return f"{o.kind}-{o.region}" if o.region else o.kind


@dataclass(frozen=True)
class Holiday:
    """All cards of one account for one holiday."""
    owner_id: int
    key: str
    cards: tuple = field(compare=False)

    @property
    def pk(self):
        return self.key

    @property
    def kind(self):
        return self.cards[0].kind


def group(occasions):
    """The holidays among these occasions."""
    def place(o):
        return o.owner_id, key_of(o)

    rows = sorted((o for o in occasions if o.kind in KINDS), key=lambda o: (place(o), o.pk))
    return [Holiday(*where, tuple(cards)) for where, cards in groupby(rows, key=place)]


def near(first, last):
    """The kinds that can matter between two moments, in any time zone."""
    # One day for the time zones, one for a reminder on the day before, one for an eve.
    first, last = first.date() - timedelta(days=3), last.date() + timedelta(days=3)
    return [kind for kind in KINDS
            if any(first <= day_in(p, year) <= last
                   for region in CELEBRATIONS[kind].get("regions", ("",))
                   for p in [SimpleNamespace(kind=kind, region=region)]
                   for year in range(first.year, last.year + 1) if happens(p, year))]


def of(user):
    return group(Occasion.of(user).filter(kind__in=KINDS))


def find(owner_id, key):
    """The holiday as it is saved right now, or None without a card for it."""
    return next((h for h in of(owner_id) if h.key == key), None)


def span(p, year):
    """From the first moment it is that day for one of the recipients to the last."""
    windows = [window(o, year) for o in p.cards]
    return min(start for start, _ in windows), max(end for _, end in windows)


def moment(rows, year):
    """When the one reminder is due.

    rows holds (card, due, extra) for every card, "extra" being the second
    reminder of the smart mode. The time is one of these: early enough that no
    card is over by then, and when most cards can be opened. Of several such
    times the first one counts. If no card is open yet, the smart mode waits
    for the morning of the first recipient.
    """
    cards = {o for o, _, _ in rows}
    windows = [card_window(o, year) for o in cards]
    last = min(end for _, end in windows)

    def best(times):
        return max((sum(start <= at < end for start, end in windows), -at.timestamp(), at) for at in times)

    count, _, at = best([due for _, due, extra in rows if not extra and due < last])
    later = [due for _, due, extra in rows if extra and due < last]
    if not count and later:
        count, _, theirs = best(later)
        at = theirs if count else at
    return at


def adopt(t):
    """Take over what was sent card by card, so that nothing is sent again.

    Rows of the release before stay as they are, apart from open ones: these
    are now up to the reminder of the holiday. Runs at every start of the
    worker, as the previous release may have been back in the meantime.
    """
    rows = (OccasionNotice.objects.filter(occasion__kind__in=KINDS, year__gte=t.year - 1)
            .select_related("occasion").order_by("pk"))
    found = {}
    for n in rows:
        found.setdefault((n.device_id, key_of(n.occasion), n.year), []).append(n)
    order = ("delivered", "scheduled", "sending", "retry", "failed", "expired")
    for (device, key, year), old in found.items():
        # Asked for again after it had been sent: it still waits.
        waiting = [n for n in old if n.status == "scheduled"]
        first = (waiting or sorted(old, key=lambda n: (order.index(n.status), n.pk)))[0]
        HolidayNotice.objects.get_or_create(
            device_id=device, holiday=key, year=year,
            defaults=dict(kind="holiday", status=first.status, attempts=first.attempts, due_at=first.due_at,
                          retry_at=first.retry_at, lease_until=first.lease_until, error=first.error,
                          delivered=min((n.delivered for n in old if n.delivered), default=None),
                          received=first.received))
    OccasionNotice.objects.filter(
        occasion__kind__in=KINDS, status__in=("scheduled", "sending", "retry")).update(
        status="expired", lease_until=None, retry_at=None, error="grouped")
