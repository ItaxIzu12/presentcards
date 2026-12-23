"""An extra reminder some days before a birthday, chosen per person.

It is saved together with the person. Its reminders follow the rules in
reminders.py but live in their own table: in Notice, a reminder ahead of the
birthday would count as the birthday's own and hide that it was missed.
"""
from django.db import transaction

from .calendar import occurrence
from .models import EarlyNotice, EarlyReminder

DAYS = (3, 7, 14)


def wanted(data):
    """The chosen days, 0 for none, or None if the app did not send the field."""
    if "early" not in data:
        return None
    days = data["early"]
    if type(days) is not int or days not in (0, *DAYS):
        raise ValueError
    return days


def show(p):
    row = getattr(p, "early", None)
    return row.days if row else 0


def save(p, days, t, moved, rezoned):
    """Apply the choice and drop reminders planned for a previous date or zone."""
    with transaction.atomic():
        if days == 0:
            EarlyReminder.objects.filter(person=p).delete()
            return
        if days:
            row, _ = EarlyReminder.objects.get_or_create(person=p, defaults={"days": days})
            if row.days != days:
                EarlyReminder.objects.filter(pk=row.pk).update(days=days)
                moved = True
        notices = EarlyNotice.objects.filter(early__person=p, year__gte=occurrence(p, t)[0])
        if moved:
            # A new day starts with an empty history, as for birthdays.
            notices.delete()
        elif rezoned:
            notices.exclude(status__in=("sending", "delivered")).delete()
