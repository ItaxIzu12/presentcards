"""Another hour for one birthday or personal occasion, or no reminder on the day.

Voluntary: without a choice the hour of the device counts. The choice belongs
to the entry, so it counts on every device. An early reminder is a choice of
its own (early.py) and stays when the day itself is switched off.
"""
from . import reminders
from .models import Device, ReminderChoice

USUAL, NEVER = "usual", "never"


def wanted(data):
    """"usual", "never" or an hour, or None if the app did not send the field."""
    if "remind" not in data:
        return None
    value = data["remind"]
    if value in (USUAL, NEVER) and isinstance(value, str):
        return value
    if type(value) is not int or not 0 <= value <= 23:
        raise ValueError
    return value


def show(p):
    row = getattr(p, "choice", None)
    if row is None:
        return USUAL
    return NEVER if row.muted else USUAL if row.hour is None else row.hour


def store(p, value, t):
    """Save the choice and move what has not been sent yet on every device."""
    if value is None or value == show(p):
        return
    whose = {reminders.TABLES[type(p)][1]: p}
    if value == USUAL:
        ReminderChoice.objects.filter(**whose).delete()
    else:
        ReminderChoice.objects.update_or_create(
            **whose, defaults=dict(muted=value == NEVER, hour=None if value == NEVER else value))
    # Read again: p still holds the previous choice.
    fresh = type(p).objects.select_related("choice").get(pk=p.pk)
    ahead = getattr(fresh, "early", None)
    for device in Device.objects.filter(owner_id=fresh.owner_id):
        reminders.replan(device, t, [fresh, *([ahead] if ahead else [])])
