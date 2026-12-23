"""Invented people for the first account of the test installation.

Runs in the api container, only through scripts/staging.sh. Does nothing once
the account has people.
"""
from datetime import timedelta
from zoneinfo import ZoneInfo

import wsgi  # noqa: F401  sets up Django
from django.conf import settings
from django.contrib.auth.models import User
from django.utils.timezone import now
from cards.models import Occasion, Person

if settings.SESSION_COOKIE_NAME != "sealday_staging_session":
    raise SystemExit("Abbruch: Das ist nicht die Testumgebung.")
owner = User.objects.filter(is_superuser=True).order_by("pk").first()
if owner is None:
    raise SystemExit("Abbruch: Es gibt noch kein Konto.")
if Person.objects.filter(owner=owner).exists():
    print("Es gibt schon Personen, nichts angelegt.")
    raise SystemExit

BERLIN = "Europe/Berlin"


def add(name, days, zone=BERLIN):
    day = now().astimezone(ZoneInfo(zone)).date() + timedelta(days=days)
    return Person.objects.create(owner=owner, name=name, day=day.day, month=day.month,
                                 zone=zone, theme="bordeaux")


add("Test Heute", 0)
add("Test Morgen", 1)
add("Test Nächste Woche", 7)
add("Test Tokio", 1, "Asia/Tokyo")
Person.objects.create(owner=owner, name="Test Schalttag", day=29, month=2, zone=BERLIN, theme="bordeaux")
someone = add("Test Hochzeitstag", 60)
day = now().astimezone(ZoneInfo(BERLIN)).date() + timedelta(days=1)
Occasion.objects.create(person=someone, kind="wedding", day=day.day, month=day.month)
print("Sechs erfundene Personen angelegt.")
