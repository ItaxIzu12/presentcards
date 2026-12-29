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
from datetime import date, timedelta

from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from django.views.decorators.http import require_POST

from .calendar import FIXED, MOST_YEARS, card_window, day_in, occasion_token, occurrence, valid_rule
from .celebrations import CELEBRATIONS, SHARED, having, languages
from .lunar import TABLES, animal
from .models import Device, LeadNotice, Occasion, OccasionLead, OccasionNotice, Person, ReminderChoice
from . import choices, early, holidays as shared, senders
from .reminders import day_key, moved as put_aside, plan
from .zones import time_zone

# How each kind gets its date, and its designs.
KINDS = {kind: (entry["dates"], entry["designs"]) for kind, entry in CELEBRATIONS.items()}
RETIRED = {"newyear": "Neujahr gehört jetzt zu „Silvester und Jahreswechsel“. Lade Sealday neu und wähle diesen Anlass."}
LABELLED = tuple(having("labelled"))
# Everyone knows these dates, so a notification may name them without a name.
# One reminder counts for all cards of such a day, see holidays.py.
PUBLIC = SHARED
REGIONS = CELEBRATIONS["fathersday"]["regions"]
LIMIT = 10  # per person
OWN_LIMIT = 50  # per account, for recipients without a person
CARD = {"recipient": 80, "headline": 90, "message": 1200, "closing": 60, "signature": 60}
VOICE = ("plural", "formal", "we")  # whom the standard texts address, and who writes
TIMING = {"kind", "day", "month", "year", "region", "rule", "every", "since", "early", "remind"}
FIELDS = {*TIMING, "person", "zone", "id", "label", "occurrence",
          "theme", "language", *VOICE, "senders", *CARD, "early", "remind"}


def problem(text, status=400):
    return JsonResponse({"error": text}, status=status)


def card(o, t, year):
    """What is printed on the card in that year, as far as it is still current."""
    fresh = o.message_until is not None and o.message_until > t
    return dict(kind=o.kind, theme=o.theme or KINDS[o.kind][1][0], language=o.language,
                **{name: getattr(o, name) for name in VOICE},
                headline=o.headline if fresh else "", message=o.message if fresh else "",
                closing=o.closing if fresh else "", signature=o.signature if fresh else "",
                senders=senders.show(o, fresh), **({"animal": sign} if (sign := animal(o.kind, year)) else {}))


def moves(o):
    """Whether its day follows from its kind or a rule. What is stored then is only a past answer."""
    return o.kind in PUBLIC or bool(o.rule)


def show(o, t):
    """For the owner only."""
    now_or_next = occurrence(o, t)
    over = now_or_next is None
    if over:
        # Over for good, or after the last year with a verified date.
        last = o.year or max(TABLES[o.kind])
        now_or_next = last, *card_window(o, last)
    year, start, end = now_or_next
    day = day_in(o, year)
    return dict(card(o, t, year), id=o.pk, label=o.label, recipient=o.recipient, region=o.region,
                day=day.day if moves(o) else o.day,
                month=day.month if moves(o) else o.month,
                rule=o.rule, every=o.every, year=year, once=o.year is not None, past=over,
                # The day itself: the card may open on its eve.
                early=early.show(o), remind=choices.show(o),
                on=day.isoformat(), start=start.isoformat(), expires=end.isoformat(),
                link="" if over else occasion_token(o, year))


def holidays(t):
    """The next day of every holiday, so that the form can name it before anything is saved.

    Counted in UTC, as there is no recipient yet. Once saved, an occasion
    shows its own date in the recipient's time zone.
    """
    kinds = [(kind, region) for kind in PUBLIC if kind not in RETIRED
             for region in CELEBRATIONS[kind].get("regions", ("",))]
    dates = []
    for kind, region in kinds:
        o = Occasion(kind=kind, region=region, own_zone="UTC", day=1, month=1)
        found = occurrence(o, t)
        if not found:
            continue  # no verified date any more
        sign = animal(kind, found[0])
        dates.append(dict(kind=kind, region=region, date=day_in(o, found[0]).isoformat(),
                          **({"animal": sign} if sign else {})))
    return dates


def without_person(user, t):
    """The account's occasions for recipients of their own, as shown to the owner."""
    rows = Occasion.objects.filter(account=user).order_by("month", "day", "pk").select_related(
        "early", "choice").prefetch_related("signers")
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
    return dict(card(o, t, year), name=o.recipient or o.name, expires=end.isoformat())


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


def timing(data):
    """Validated fields: which occasion it is, and when."""
    kind = data["kind"]
    if not isinstance(kind, str) or kind not in KINDS:
        raise ValueError
    dates = KINDS[kind][0]
    regions = CELEBRATIONS[kind].get("regions", ("",))
    region = data.get("region") or regions[0]
    if region not in regions:
        raise ValueError
    fields = dict(kind=kind, region=region, year=None)
    rule, every, since = data.get("rule", ""), data.get("every", 1), data.get("since")
    if not isinstance(rule, str) or (rule and (dates != "either" or not valid_rule(rule))):
        raise ValueError
    if number(every, 1, MOST_YEARS) > 1:
        # Its first year is part of the rule. A year of its own means once.
        if dates not in ("yearly", "either"):
            raise ValueError
        since = number(since, 2000, 2100)
    elif since is not None:
        raise ValueError
    if (rule or since) and data.get("year") is not None:
        raise ValueError
    # An app from before this sends none of it. What is saved stays, unless it says "once".
    if {"rule", "every"} & set(data) or dates != "either" or data.get("year") is not None:
        fields.update(rule=rule, every=every, since=since)
    if dates == "fixed":
        fields["day"], fields["month"] = FIXED[kind]
    elif dates in ("movable", "lunar"):
        # Only a previous release still reads this one.
        o = Occasion(**fields, day=1, month=1, own_zone="UTC")
        found = occurrence(o, now())
        this_year = day_in(o, found[0] if found else max(TABLES[kind]))
        fields["day"], fields["month"] = this_year.day, this_year.month
    elif rule:
        # The month counts for a weekday; Easter needs neither. As above, for a previous release.
        month = 1 if rule.startswith("easter") else number(data["month"], 1, 12)
        o = Occasion(**fields, day=1, month=month, own_zone="UTC")
        this_year = day_in(o, occurrence(o, now())[0])
        fields["day"], fields["month"] = this_year.day, this_year.month
    else:
        fields["day"], fields["month"] = number(data["day"], 1, 31), number(data["month"], 1, 12)
        if dates == "once" or (dates == "either" and data.get("year") is not None):
            fields["year"] = number(data["year"], 2000, 2100)
        date(fields["year"] or 2000, fields["month"], fields["day"])
    # Holidays have one reminder for all cards, so a single card has no say.
    fields["early"] = 0 if kind in PUBLIC else early.wanted(data)
    fields["remind"] = choices.USUAL if kind in PUBLIC else choices.wanted(data)
    return fields


def cleaned(data):
    """timing() and what the card says."""
    fields = timing(data)
    kind = fields["kind"]
    fields["label"] = text(data.get("label", ""), 60)
    if bool(fields["label"]) != (kind in LABELLED):
        raise ValueError
    # Older versions of the app send no card; what is saved stays.
    if "theme" in data:
        if data["theme"] not in KINDS[kind][1]:
            raise ValueError
        fields["theme"] = data["theme"]
    if "language" in data:
        if data["language"] not in languages(kind):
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


def dates(user, data):
    """What would come of these choices: the next dates, and when for each of them
    the day is, the card opens and closes. For the first one also the reminders.

    Nothing is saved. The form asks here instead of working anything out.
    """
    if not {"kind"} <= set(data) <= {*TIMING, "person", "zone", "id"} or ("person" in data) == ("zone" in data):
        raise ValueError
    fields = timing(data)
    days, remind = fields.pop("early") or 0, fields.pop("remind")
    own = number(data["id"], 1, 10**18) if "id" in data else 0
    if own:
        Occasion.of(user).get(pk=own)
    zone = (Person.objects.get(pk=number(data["person"], 1, 10**18), owner=user).zone if "person" in data
            else time_zone(data["zone"]))
    t = now()
    o = Occasion(pk=own, account=user, own_zone=zone, **fields)
    o.choice = ReminderChoice(muted=remind == choices.NEVER, hour=remind if type(remind) is int else None)
    rows, after = [], t
    while len(rows) < 3 and (found := occurrence(o, after)):
        year, start, end = found
        if not rows and fields.get("since") not in (None, year):
            break  # Its first day is over. save() refuses that as well.
        rows.append(dict(on=day_in(o, year).isoformat(), opens=start.isoformat(), closes=end.isoformat()))
        after = end
    devices = list(Device.objects.filter(owner=user))
    planned = set()
    # A new entry on the day itself is reminded of at once, even if the hour has passed.
    new = not own
    if rows and devices:
        year, start, _ = occurrence(o, t)
        # Reminders are only planned for the years around. Ask as if it were soon.
        near = max(t, start - timedelta(days=early.DAYS[-1] + 2))
        subjects = [(o, False)]
        if o.kind in PUBLIC:
            # One reminder for all cards of that day, so the others have a say.
            cards = Occasion.of(user).filter(kind=o.kind, region=o.region).exclude(pk=own)
            subjects = [(shared.Holiday(user.pk, shared.key_of(o), (*cards, o)), False)]
            new = new and not cards
        elif days:
            subjects.append((OccasionLead(pk=0, occasion=o, days=days), True))
        for d in devices:
            for p, ahead in subjects:
                planned |= {(max(due, t).isoformat(), ahead) for y, _, due, end, until in plan(d, p, near)
                            if y == year and (due > t or new and t < end and (until is None or t < until))}
    return JsonResponse(dict(dates=rows, devices=len(devices),
                             reminders=[dict(at=at, early=ahead) for at, ahead in sorted(planned)]))


@never_cache
@require_POST
@sensitive_post_parameters()
@sensitive_variables("data", "fields")
def change(request, operation):
    from .views import state_data  # views.py lists this route, so not at the top
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    if operation not in ("save", "delete", "renew", "dates"):
        return problem("Nicht gefunden.", 404)
    if request.content_type != "application/json":
        return problem("JSON erforderlich.", 415)
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError
        if operation == "dates":
            return dates(request.user, data)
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
    """What decides about the day, never the date it happens to have this year.

    Mother's Day saved again a year later is still the same day, and its link stays.
    """
    if o.kind in PUBLIC:
        return o.kind, o.region
    if o.rule:
        return o.kind, "" if o.rule.startswith("easter") else o.month, o.rule
    return o.kind, o.day, o.month, o.year


def same(o):
    """What makes two occasions the same one: for whom, what and which day.

    How often it comes does not count: every year and every fifth year still
    share a day, and with it a reminder.
    """
    return (o.person_id, " ".join((o.recipient or o.name).split()).casefold(), o.label.casefold(), slot(o)[:3])


def twice(o, others, t):
    """Whether one of the others is the same occasion. Two that happen once are not, in different years.

    One that happened and is over does not count: its day may now come every year.
    """
    return any(same(o) == same(x) and (o.year is None or x.year is None or o.year == x.year)
               and occurrence(x, t) for x in others)


@sensitive_variables("fields")
def save(user, person_id, occasion_id, fields, opened=None):
    """Create or change an occasion. Without a person it belongs to the account itself."""
    t = now()
    signers, days, remind = fields.pop("senders", None), fields.pop("early"), fields.pop("remind")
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
        rare, known = occasion.every > 1, (same(occasion), occasion.year)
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
            occasion.theme = KINDS[occasion.kind][1][0] if occasion.kind in PUBLIC else ""
        if occasion.language not in languages(occasion.kind):
            occasion.language = "de"
        current = occurrence(occasion, t)
        if not current:
            return problem("Dafür kennt Sealday noch kein geprüftes Datum." if occasion.kind in TABLES else
                           "Dieser Tag ist schon vorbei. Wähle ein Datum in der Zukunft.")
        # The same as before may be saved again, also where there are two already.
        if (occasion_id is None or known != (same(occasion), occasion.year)) and twice(
                occasion, others.exclude(pk=occasion_id).select_related("person"), now()):
            return problem("Diesen Anlass gibt es für den Namen auf der Karte schon. Ändere die vorhandene Karte.", 409)
        if fields.get("since") and current[0] != fields["since"]:
            return problem("Dieser Tag ist schon vorbei. Wähle ein späteres Jahr.")
        moved = when != slot(occasion) or bool(
            before and before[0] != current[0] and (rare or occasion.every > 1))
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
        early.save(occasion, days, day or day_key(occasion),
                   min(current[0], before[0]) if before else current[0], False)
        choices.store(occasion, remind, t)
    return None


def replan(occasion, year):
    """Another time zone: plan afresh, but never repeat a reminder already sent."""
    for rows in (OccasionNotice.objects.filter(occasion=occasion), LeadNotice.objects.filter(lead__occasion=occasion)):
        rows.filter(year__gte=year).exclude(status__in=("sending", "delivered")).delete()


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
