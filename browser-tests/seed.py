"""Creates one invented account inside the disposable API container.

Reads a JSON description from the first argument and prints session and card
links as JSON. Only ever run by the browser tests, never on a real database.
"""
import hashlib
import json
import secrets
import sys
import uuid
from datetime import timedelta
from importlib import import_module
from zoneinfo import ZoneInfo

import wsgi  # noqa: F401  sets up Django
from django.conf import settings
from django.contrib.auth import BACKEND_SESSION_KEY, HASH_SESSION_KEY, SESSION_KEY
from django.contrib.auth.models import User
from django.utils.timezone import now
from cards import senders
from cards.calendar import occasion_token, occurrence, token
from cards.models import Bucket, CardEvent, EarlyReminder, Invite, Occasion, OccasionLead, Person, Relation, Release, ReminderChoice
from cards.occasions import FIXED, KINDS, VOICE

wanted = json.loads(sys.argv[1])
# All tests share one IP address, so each one starts with fresh limits.
Bucket.objects.all().delete()
password = "Erfundenes-Testpasswort-" + uuid.uuid4().hex[:8]
make = User.objects.create_superuser if wanted.get("admin") else User.objects.create_user
user = make("test-" + uuid.uuid4().hex[:10], password=password)


def choose(item, **whose):
    """Another hour, or "never"."""
    if "remind" in item:
        never = item["remind"] == "never"
        ReminderChoice.objects.create(muted=never, hour=None if never else item["remind"], **whose)


def occasion_for(item, **whose):
    """One occasion of a person, or of the account for a recipient of its own. Returns its link."""
    when = now().astimezone(ZoneInfo("Europe/Berlin")).date() + timedelta(days=item.get("inDays", 0))
    kind = item["kind"]
    # Holidays have their own date, one-time events a year.
    day, month = FIXED.get(kind, (when.day, when.month))
    text = {k: item.get(k, "") for k in ("recipient", "headline", "message", "closing", "signature")}
    occasion = Occasion(**whose, kind=kind, label=item.get("label", ""), day=day, month=month,
                        year=when.year if KINDS[kind][0] == "once" or item.get("once") else None,
                        region="de" if kind == "fathersday" else "", language=item.get("language", "de"),
                        **{name: item.get(name, False) for name in VOICE},
                        theme=item.get("theme", KINDS[kind][1][0]), **text)
    current = occurrence(occasion, now())
    occasion.message_until = current[2] if current and any(text.values()) else None
    occasion.save()
    choose(item, occasion=occasion)
    if item.get("early"):
        OccasionLead.objects.create(occasion=occasion, days=item["early"])
    return occasion_token(occasion, current[0]) if current else ""


people = []
for entry in wanted.get("people", []):
    day = now().astimezone(ZoneInfo("Europe/Berlin")).date() + timedelta(days=entry.get("inDays", 0))
    person = Person(owner=user, name=entry["name"], day=day.day, month=day.month,
                    zone=entry.get("zone", "Europe/Berlin"), theme=entry.get("theme", "bordeaux"),
                    headline=entry.get("headline", ""), message=entry.get("message", ""),
                    signature=entry.get("signature", ""),
                    language=entry.get("language", "de"),
                    **{name: entry.get(name, False) for name in VOICE})
    signers = senders.cleaned(entry["senders"]) if "senders" in entry else None
    if signers:
        person.signature = senders.summary(signers)
    year, _, expiry = occurrence(person, now())
    if person.headline or person.message or person.signature:
        person.message_until = expiry
    person.save()
    CardEvent.objects.bulk_create(CardEvent(person=person, year=y, kind="shared") for y in entry.get("shared", []))
    senders.store(person, signers)
    choose(entry, person=person)
    if entry.get("relation"):
        Relation.objects.create(person=person, kind=entry["relation"], label=entry.get("relationLabel", ""))
    if entry.get("early"):
        EarlyReminder.objects.create(person=person, days=entry["early"])
    links = [occasion_for(item, person=person) for item in entry.get("occasions", [])]
    people.append({"name": person.name, "id": person.pk, "link": token(person, year), "occasions": links})
own = [occasion_for(item, account=user, own_zone=item.get("zone", "Europe/Berlin"))
       for item in wanted.get("occasions", [])]
session = import_module(settings.SESSION_ENGINE).SessionStore()
session[SESSION_KEY] = str(user.pk)
session[BACKEND_SESSION_KEY] = "django.contrib.auth.backends.ModelBackend"
session[HASH_SESSION_KEY] = user.get_session_auth_hash()
session.create()
for feature in wanted.get("features", []):
    Release.objects.create(owner=user, feature=feature)
invite = ""
if wanted.get("invite"):
    invite = secrets.token_urlsafe(32)
    Invite.objects.create(digest=hashlib.sha256(invite.encode()).hexdigest(), created_by=user,
                          expires=now() + timedelta(days=14))
print(json.dumps({"username": user.username, "password": password,
                  "session": session.session_key, "people": people, "occasions": own, "invite": invite}))
