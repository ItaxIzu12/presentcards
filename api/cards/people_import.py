"""Several new people at once, from a file the browser has read.

The file itself never gets here: the browser sends only the people someone
ticked, and of them only the fields below. An import adds people and nothing
else. It never changes an entry that exists, so there is nothing to overwrite.
"""
import json
from datetime import date

from django.contrib.auth.models import User
from django.db import transaction
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from django.views.decorators.http import require_POST

from . import relations
from .calendar import CYCLES, occurrence
from .models import Person
from .occasions import number, problem
from .zones import time_zone

BATCH = 100  # per request, so that it stays below the body limit of 16 KB
ACCOUNT = 1000  # people an account can reach by importing
ROTATION = "luxury2"  # as for a person added by hand
# Anything else is refused, above all a year of birth.
NEEDED = {"name", "day", "month", "zone"}
OPTIONAL = {"relation", "relationLabel", "language", "formal"}


def cleaned(row):
    if not isinstance(row, dict) or not NEEDED <= set(row) <= NEEDED | OPTIONAL:
        raise ValueError
    name = row["name"]
    if not isinstance(name, str) or not name.strip() or len(name) > 80 or "\0" in name:
        raise ValueError
    day, month = number(row["day"], 1, 31), number(row["month"], 1, 12)
    date(2000, month, day)
    card, relation = relations.wanted(row)
    return dict(name=name.strip(), day=day, month=month, zone=time_zone(row["zone"]), **card), relation


@never_cache
@require_POST
@sensitive_post_parameters()
@sensitive_variables("data", "people", "fields", "known")
def add(request):
    """All of the people sent or none. Those already in the list are left out and counted."""
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    if request.content_type != "application/json":
        return problem("JSON erforderlich.", 415)
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict) or set(data) != {"people"} or not isinstance(data["people"], list):
            raise ValueError
        if not 1 <= len(data["people"]) <= BATCH:
            raise ValueError
        people = [cleaned(row) for row in data["people"]]
    except (ValueError, TypeError, KeyError, RecursionError, OverflowError):
        return problem("Bitte Eingaben prüfen.")
    with transaction.atomic():
        # The same lock as relations.twice(): two requests cannot add someone twice.
        User.objects.select_for_update().get(pk=request.user.pk)
        rows = Person.objects.filter(owner=request.user).values_list("name", "day", "month", "theme")
        known = {(relations.same(name), day, month) for name, day, month, _ in rows}
        cycle = CYCLES[ROTATION]
        used = {theme: sum(row[3] == theme for row in rows) for theme in cycle}
        total, created = len(rows), 0
        for fields, relation in people:
            key = (relations.same(fields["name"]), fields["day"], fields["month"])
            if key in known:
                continue
            if total + created >= ACCOUNT:
                transaction.set_rollback(True)
                return problem(f"Mit einem Import sind höchstens {ACCOUNT} Personen je Konto möglich.", 409)
            known.add(key)
            theme = min(cycle, key=used.get)
            used[theme] += 1
            person = Person(owner=request.user, theme=theme, rotation=ROTATION, **fields)
            person.rotation_start = occurrence(person, now())[0]
            person.save()
            relations.store(person, relation)
            created += 1
    return JsonResponse({"created": created, "known": len(people) - created})
