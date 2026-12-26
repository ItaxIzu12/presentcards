"""Occasions besides the birthday, each with a card of its own.

An occasion is for a saved person and uses that person's name and time zone, or
for a recipient of its own with both entered here, never for both. When it
takes place and how long its card is open is decided in calendar.py.
Reminders follow the same rules as birthdays (reminders.py) but live in their
own table: a previous release would take an occasion's row for the birthday's.

The birthday has nothing to do with any of this: its card, link and texts
belong to the person (views.py).
"""
import json
import re
import secrets
import uuid
from datetime import date
from zoneinfo import ZoneInfo

from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from django.views.decorators.http import require_POST

from .calendar import FIXED, MOVABLE, card_window, day_in, occasion_token, occurrence
from .models import Occasion, OccasionNotice, Person
from . import senders
from .holidays import KINDS as HOLIDAYS
from .reminders import day_key, moved as put_aside

# Designs per occasion, the first one is the default. Same lists as in
# web/app/occasion-cards.ts, compared by scripts/check_designs.py.
HOLY_EVE = ("candlelight", "parcel")
FESTIVE = ("fir", "starlight")
COUNTDOWN = ("sparkler", "fireworks")
TURN = ("midnight", "firstlight")
VOWS = ("wreath", "rings")
LOVE = ("rosewood", "lantern")
PARENTS = ("peony", "oak")
PERSONAL = ("horizon", "paperboat")
# How each occasion gets its date: "fixed" and "movable" need none, "yearly"
# is a day and month, "once" has a year as well, "either" leaves the choice.
KINDS = {
    "holyeve": ("fixed", HOLY_EVE),
    "christmas": ("fixed", FESTIVE),
    "silvester": ("fixed", COUNTDOWN + TURN),  # New Year's Eve and the turn of the year
    "newyear": ("fixed", TURN),  # retired, see below
    "marriage": ("once", VOWS),
    "wedding": ("yearly", LOVE),  # the anniversary; its name is older than "marriage"
    "anniversary": ("yearly", LOVE),
    "mothersday": ("movable", PARENTS),
    "fathersday": ("movable", tuple(reversed(PARENTS))),
    "milestone": ("once", PERSONAL),
    "nameday": ("yearly", PERSONAL),
    "custom": ("either", PERSONAL),
}
# New Year's Day became part of "silvester". Cards made for it before keep
# their date, text and link, and can be edited, but there are no new ones.
RETIRED = {"newyear": "Neujahr gehört jetzt zu „Silvester und Jahreswechsel“. Lade Sealday neu und wähle diesen Anlass."}
LABELLED = ("custom", "milestone")
# Everyone knows these dates, so a notification may name them without a name.
# One reminder counts for all cards of such a day, see holidays.py.
PUBLIC = HOLIDAYS
REGIONS = ("de", "at", "ch")
LANGUAGES = ("de", "en")
LIMIT = 10  # per person
OWN_LIMIT = 50  # per account, for recipients without a person
CARD = {"recipient": 80, "headline": 90, "message": 1200, "closing": 60, "signature": 60}
VOICE = ("plural", "formal", "we")  # whom the standard texts address, and who writes
FIELDS = {"person", "zone", "id", "kind", "label", "day", "month", "year", "region", "occurrence",
          "theme", "language", *VOICE, "senders", *CARD}


def problem(text, status=400):
    return JsonResponse({"error": text}, status=status)


def card(o, t):
    """What is printed on the card, as far as it is still current."""
    fresh = o.message_until is not None and o.message_until > t
    return dict(kind=o.kind, theme=o.theme or KINDS[o.kind][1][0], language=o.language,
                **{name: getattr(o, name) for name in VOICE},
                headline=o.headline if fresh else "", message=o.message if fresh else "",
                closing=o.closing if fresh else "", signature=o.signature if fresh else "",
                senders=senders.show(o, fresh))


def show(o, t):
    """For the owner only."""
    now_or_next = occurrence(o, t)
    year, start, end = now_or_next or (o.year, *card_window(o, o.year))
    day = day_in(o, year)
    return dict(card(o, t), id=o.pk, label=o.label, recipient=o.recipient, region=o.region,
                day=day.day if o.kind in (*MOVABLE, *FIXED) else o.day,
                month=day.month if o.kind in (*MOVABLE, *FIXED) else o.month,
                year=year, once=o.year is not None, past=now_or_next is None,
                start=start.isoformat(), expires=end.isoformat(),
                link=occasion_token(o, year) if now_or_next else "")


def holidays(t):
    """The next day of every holiday, so that the form can name it before anything is saved.

    Counted in UTC, as there is no recipient yet. Once saved, an occasion
    shows its own date in the recipient's time zone.
    """
    kinds = [(kind, region) for kind in PUBLIC if kind not in RETIRED
             for region in (REGIONS if kind == "fathersday" else ("",))]
    dates = []
    for kind, region in kinds:
        o = Occasion(kind=kind, region=region, own_zone="UTC", day=1, month=1)
        dates.append(dict(kind=kind, region=region, date=day_in(o, occurrence(o, t)[0]).isoformat()))
    return dates


def without_person(user, t):
    """The account's occasions for recipients of their own, as shown to the owner."""
    rows = Occasion.objects.filter(account=user).order_by("month", "day", "pk").prefetch_related("signers")
    return [dict(show(o, t), zone=o.own_zone) for o in rows]


def public_card(link):
    """The card behind a full, current link, or None. Never the label."""
    if not re.fullmatch(r"o[1-9]\d{0,17}\.\d{4}\.[0-9a-f]{64}", link):
        return None
    o = (Occasion.objects.filter(Q(person__owner__is_active=True) | Q(account__is_active=True),
                                 pk=int(link[1:].split(".")[0])).select_related("person").first())
    t = now()
    current = occurrence(o, t) if o else None
    if not current:
        return None
    year, start, end = current
    if not secrets.compare_digest(occasion_token(o, year), link) or not start <= t < end:
        return None
    return dict(card(o, t), name=o.recipient or o.name, expires=end.isoformat())


def number(value, low, high):
    if type(value) is not int or not low <= value <= high:
        raise ValueError
    return value


def text(value, limit, lines=False):
    """A string without surrounding or, unless it has lines, repeated spaces."""
    if not isinstance(value, str) or "\0" in value:
        raise ValueError
    value = value.strip() if lines else " ".join(value.split())
    if len(value) > limit:
        raise ValueError
    return value


def time_zone(value):
    if not isinstance(value, str) or not 1 <= len(value) <= 64:
        raise ValueError
    return ZoneInfo(value).key  # an unknown one is a KeyError


def cleaned(data):
    """Validated fields: what the occasion is, when, and what its card says."""
    kind = data["kind"]
    if not isinstance(kind, str) or kind not in KINDS:
        raise ValueError
    dates, themes = KINDS[kind]
    label = text(data.get("label", ""), 60)
    if bool(label) != (kind in LABELLED):
        raise ValueError
    region = data.get("region") or ("de" if kind == "fathersday" else "")
    if region not in (REGIONS if kind == "fathersday" else ("",)):
        raise ValueError
    fields = dict(kind=kind, label=label, region=region, year=None)
    if dates == "fixed":
        fields["day"], fields["month"] = FIXED[kind]
    elif dates == "movable":
        this_year = day_in(Occasion(**fields), now().year)
        fields["day"], fields["month"] = this_year.day, this_year.month
    else:
        fields["day"], fields["month"] = number(data["day"], 1, 31), number(data["month"], 1, 12)
        if dates == "once" or (dates == "either" and data.get("year") is not None):
            fields["year"] = number(data["year"], 2000, 2100)
        date(fields["year"] or 2000, fields["month"], fields["day"])
    # Older versions of the app send no card; what is saved stays.
    if "theme" in data:
        if data["theme"] not in themes:
            raise ValueError
        fields["theme"] = data["theme"]
    if "language" in data:
        if data["language"] not in LANGUAGES:
            raise ValueError
        fields["language"] = data["language"]
    for name in VOICE:
        if name in data:
            if not isinstance(data[name], bool):
                raise ValueError
            fields[name] = data[name]
    for name, limit in CARD.items():
        if name in data:
            fields[name] = text(data[name], limit, lines=name == "message")
    if (signers := senders.wanted(data)) is not None:
        fields["senders"] = signers
        fields["signature"] = senders.summary(fields["senders"])
    return fields


@never_cache
@require_POST
@sensitive_post_parameters()
@sensitive_variables("data", "fields")
def change(request, operation):
    from .views import state_data  # views.py lists this route, so not at the top
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    if operation not in ("save", "delete", "renew"):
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
            Occasion.of(request.user).get(pk=number(data["id"], 1, 10**18)).delete()
        elif operation == "renew":
            if set(data) != {"id"}:
                raise ValueError
            o = Occasion.of(request.user).get(pk=number(data["id"], 1, 10**18))
            o.salt = uuid.uuid4()
            o.save(update_fields=["salt"])
        else:
            # A person or a time zone of its own, never both and never neither.
            if not {"kind"} <= set(data) <= FIELDS or ("person" in data) == ("zone" in data):
                raise ValueError
            fields = cleaned(data)
            if "zone" in data:
                fields["own_zone"] = time_zone(data["zone"])
                if not fields.get("recipient"):
                    raise ValueError
            refusal = save(request.user, number(data["person"], 1, 10**18) if "person" in data else None,
                           number(data["id"], 1, 10**18) if "id" in data else None, fields,
                           data.get("occurrence"))
            if refusal:
                return refusal
    except (Person.DoesNotExist, Occasion.DoesNotExist):
        return problem("Nicht gefunden.", 404)
    except (ValueError, TypeError, KeyError, RecursionError, OverflowError):
        return problem("Bitte Eingaben prüfen.")
    return state_data(request)


def slot(o):
    """What decides about the day. For a fixed holiday the kind says it all."""
    return [o.kind, *((None, None) if o.kind in FIXED else (o.day, o.month)), o.year, o.region]


@sensitive_variables("fields")
def save(user, person_id, occasion_id, fields, opened=None):
    """Create or change an occasion. Without a person it belongs to the account itself."""
    t = now()
    signers = fields.pop("senders", None)
    with transaction.atomic():
        # Locked, so parallel requests cannot pass the limit together.
        if person_id is None:
            person = None
            User.objects.select_for_update().get(pk=user.pk)
            others, limit, whose = Occasion.objects.filter(account=user), OWN_LIMIT, "ohne gespeicherte Person"
        else:
            person = Person.objects.select_for_update().get(pk=person_id, owner=user)
            others, limit, whose = person.occasion_set, LIMIT, "je Person"
        if others.exclude(pk=occasion_id).count() >= limit:
            return problem(f"Mehr als {limit} Anlässe {whose} sind nicht möglich.", 409)
        if occasion_id is None:
            occasion, before, old_zone = Occasion(person=person), None, None
        else:
            occasion = Occasion.of(user).select_for_update(of=("self",)).get(pk=occasion_id)
            before, old_zone = occurrence(occasion, t), occasion.zone
            if opened is not None and (not before or before[0] != opened):
                return problem("Der Anlass ist inzwischen vorbei. Bitte öffne ihn noch einmal.", 409)
        if fields["kind"] in RETIRED and occasion.kind != fields["kind"]:
            return problem(RETIRED[fields["kind"]], 409)
        when, day = slot(occasion), "" if occasion_id is None else day_key(occasion)
        printed = "" if occasion_id is None else occasion.recipient or occasion.name
        # One or the other; what belonged to the previous choice goes.
        occasion.person, occasion.account = person, None if person else user
        occasion.own_zone = fields.pop("own_zone", "")
        if person and fields.get("recipient", occasion.recipient) == " ".join(person.name.split()):
            fields["recipient"] = ""  # nothing of its own, so it follows the person
        for name, value in fields.items():
            setattr(occasion, name, value)
        if "theme" not in fields and occasion.theme not in KINDS[occasion.kind][1]:
            # Written out, because a previous release has no default for newer kinds.
            occasion.theme = KINDS[occasion.kind][1][0] if occasion.kind in FIXED else ""
        current = occurrence(occasion, t)
        if not current:
            return problem("Dieser Tag ist schon vorbei. Wähle ein Datum in der Zukunft.")
        moved = when != slot(occasion)
        if moved or printed != (occasion.recipient or occasion.name):
            # Links already shared were for another day or another name.
            occasion.salt = uuid.uuid4()
        written = occasion.headline or occasion.message or occasion.closing or occasion.signature
        occasion.message_until = current[2] if written else None
        occasion.save()
        senders.store(occasion, signers)
        if moved and occasion_id is not None:
            since = min(current[0], before[0]) if before else current[0]
            put_aside(OccasionNotice.objects.filter(occasion=occasion, year__gte=since), day, day_key(occasion))
        elif old_zone not in (None, occasion.zone):
            replan(occasion, current[0])
    return None


def replan(occasion, year):
    """Another time zone: plan afresh, but never repeat a reminder already sent."""
    OccasionNotice.objects.filter(occasion=occasion, year__gte=year).exclude(
        status__in=("sending", "delivered")).delete()


def rezoned(person, t):
    """The person's time zone changed, and with it that of the occasions."""
    for occasion in person.occasion_set.all():
        current = occurrence(occasion, t)
        if not current:
            continue
        if occasion.message_until:
            # The text goes with the card, and the card now ends at another moment.
            Occasion.objects.filter(pk=occasion.pk).update(message_until=current[2])
        replan(occasion, current[0])
