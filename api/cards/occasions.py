"""Yearly occasions besides the birthday: private to the account, without a card.

An occasion belongs to a person and uses that person's time zone. Reminders
follow the same rules as birthdays (reminders.py) but live in their own table:
a previous release would take an occasion's row for the birthday's.
"""
import json
from datetime import date

from django.db import transaction
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from django.views.decorators.http import require_POST

from .calendar import occurrence
from .models import Occasion, OccasionNotice, Person

KINDS = ("wedding", "nameday", "custom")
LIMIT = 10


def problem(text, status=400):
    return JsonResponse({"error": text}, status=status)


def show(o, t):
    """For the owner only. The public card never contains occasions."""
    year, start, end = occurrence(o, t)
    return dict(id=o.pk, kind=o.kind, label=o.label, day=o.day, month=o.month,
                year=year, start=start.isoformat(), expires=end.isoformat())


def number(value, low, high):
    if type(value) is not int or not low <= value <= high:
        raise ValueError
    return value


def cleaned(data):
    """Validated kind, label, day and month."""
    if data["kind"] not in KINDS:
        raise ValueError
    label = data.get("label", "")
    if not isinstance(label, str) or "\0" in label:
        raise ValueError
    label = " ".join(label.split())
    if len(label) > 60 or bool(label) != (data["kind"] == "custom"):
        raise ValueError
    day, month = number(data["day"], 1, 31), number(data["month"], 1, 12)
    date(2000, month, day)
    return dict(kind=data["kind"], label=label, day=day, month=month)


@never_cache
@require_POST
@sensitive_post_parameters()
@sensitive_variables("data", "fields")
def change(request, operation):
    from .views import state_data  # views.py lists this route, so not at the top
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    if operation not in ("save", "delete"):
        return problem("Nicht gefunden.", 404)
    if request.content_type != "application/json":
        return problem("JSON erforderlich.", 415)
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError
        if operation == "delete":
            if set(data) != {"id"}:
                raise ValueError
            Occasion.objects.get(pk=number(data["id"], 1, 10**18), person__owner=request.user).delete()
        else:
            if not {"person", "kind", "day", "month"} <= set(data) <= {"person", "kind", "day", "month", "label", "id"}:
                raise ValueError
            fields = cleaned(data)
            refusal = save(request.user, number(data["person"], 1, 10**18),
                           number(data["id"], 1, 10**18) if "id" in data else None, fields)
            if refusal:
                return refusal
    except (Person.DoesNotExist, Occasion.DoesNotExist):
        return problem("Nicht gefunden.", 404)
    except (ValueError, TypeError, KeyError, RecursionError, OverflowError):
        return problem("Bitte Eingaben prüfen.")
    return state_data(request)


@sensitive_variables("fields")
def save(user, person_id, occasion_id, fields):
    with transaction.atomic():
        # Locked, so parallel requests cannot pass the limit together.
        person = Person.objects.select_for_update().get(pk=person_id, owner=user)
        if occasion_id is None:
            if person.occasion_set.count() >= LIMIT:
                return problem(f"Mehr als {LIMIT} Anlässe je Person sind nicht möglich.", 409)
            Occasion.objects.create(person=person, **fields)
            return None
        occasion = person.occasion_set.get(pk=occasion_id)
        moved = (occasion.day, occasion.month) != (fields["day"], fields["month"])
        for name, value in fields.items():
            setattr(occasion, name, value)
        occasion.save()
        if moved:
            # A new date starts with an empty history, as for birthdays.
            OccasionNotice.objects.filter(occasion=occasion, year__gte=occurrence(occasion, now())[0]).delete()
    return None


def rezoned(person, t):
    """The person's time zone changed: plan afresh, but never repeat one already sent."""
    for occasion in person.occasion_set.all():
        OccasionNotice.objects.filter(occasion=occasion, year__gte=occurrence(occasion, t)[0]).exclude(
            status__in=("sending", "delivered")).delete()
