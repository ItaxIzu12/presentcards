"""An extra reminder some days before a birthday or a personal occasion.

It is saved together with the person or the occasion. Its reminders follow the rules in
reminders.py but live in their own tables: in Notice, a reminder ahead of the
birthday would count as the birthday's own and hide that it was missed.
"""
from django.db import transaction

from .models import EarlyNotice, EarlyReminder, LeadNotice, OccasionLead, Person
from .reminders import day_key, moved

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


def save(p, days, before, year, rezoned):
    """Apply the choice and drop reminders planned for a previous date or zone.

    "before" is the day_key() the date had, "year" the first that counts.
    """
    after = day_key(p)
    model, history, whose, of = ((EarlyReminder, EarlyNotice, "person", "early") if isinstance(p, Person)
                                 else (OccasionLead, LeadNotice, "occasion", "lead"))
    with transaction.atomic():
        if days == 0:
            model.objects.filter(**{whose: p}).delete()
            return
        row = model.objects.filter(**{whose: p}).first()
        if days and not row:
            row = model.objects.create(**{whose: p}, days=days)
        if not row:
            return
        old, new = row.days, days or row.days
        if old != new:
            model.objects.filter(pk=row.pk).update(days=new)
        notices = history.objects.filter(**{of: row}, year__gte=year)
        if (old, before) != (new, after):
            moved(notices, f"{old}-{before}", f"{new}-{after}")
        elif rezoned:
            notices.exclude(status__in=("sending", "delivered")).delete()
