import hashlib, json, os, re, uuid, secrets
from datetime import date, datetime
from zoneinfo import ZoneInfoNotFoundError
from django.contrib import auth
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.conf import settings
from django.urls import path
from django.http import JsonResponse, HttpResponseNotModified
from django.db import connection
from django.db.models import Prefetch
from django.utils.crypto import salted_hmac
from django.middleware.csrf import get_token
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST, require_GET
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from .models import CardEvent, EarlyReminder, Notice, Occasion, OccasionLead, Person, Device, WorkerState
from . import accounts, choices, early, features, feedback, invites, limit, occasions, own_account, people_import, relations, reminders, senders, statistics, traditions
from .push import subscription_keys
from pywebpush import webpush, WebPushException
from .zones import time_zone
from .calendar import occurrence, token, theme_for, CYCLES, ALL_THEMES_2


def error(status=400):
    return JsonResponse({"error": "Anfrage nicht möglich"}, status=status)


def summaries(user, t):
    """Per person whose card is valid now: the best reminder outcome on any device.

    "delivered" only means a push service accepted it, not that it was seen.
    """
    rank = {"delivered": 4, "sending": 3, "scheduled": 3, "retry": 2, "failed": 1, "expired": 1}
    best = {}
    for pid, year, status, delivered in Notice.objects.filter(
            person__owner=user, year__gte=t.year - 1).exclude(kind__contains="@").values_list("person_id", "year", "status", "delivered"):
        if rank.get(status, 0) > rank.get(best.get((pid, year), {}).get("status"), 0):
            best[(pid, year)] = {"status": "pending" if status in ("sending", "scheduled") else status,
                                 "at": delivered.isoformat() if delivered else None}
    return best


def people_of(user):
    return Person.objects.filter(owner=user).order_by("month", "day").select_related("early", "choice", "relation").prefetch_related(
        "signers", Prefetch("occasion_set", Occasion.objects.order_by("month", "day", "pk").select_related(
            "early", "choice").prefetch_related("signers")),
        Prefetch("cardevent_set", CardEvent.objects.filter(kind="shared"), to_attr="shares"))


def shared_years(p):
    """Years only. Whether a card was opened stays with the statistics and is never shown."""
    rows = p.shares if hasattr(p, "shares") else p.cardevent_set.filter(kind="shared")
    return sorted(e.year for e in rows)


def show(p, t, private=False, summary=None):
    y, start, end = occurrence(p, t)
    data = dict(
        name=p.name,
        theme=theme_for(p, y),
        headline=p.headline if p.message_until and p.message_until > t else "",
        message=p.message if p.message_until and p.message_until > t else "",
        signature=p.signature if p.message_until and p.message_until > t else "",
        senders=senders.show(p, p.message_until and p.message_until > t),
        expires=end.isoformat(),
        **relations.printed(p),
    )
    if private:
        data.update(
            id=p.pk,
            rotation=p.rotation,
            occurrenceYear=y,
            day=p.day,
            month=p.month,
            zone=p.zone,
            start=start.isoformat(),
            link=token(p, y),
            occasions=[occasions.show(o, t) for o in p.occasion_set.all()],
            early=early.show(p),
            remind=choices.show(p),
            shared=shared_years(p),
            **relations.show(p),
        )
        if summary is not None and start <= t < end and (p.pk, y) in summary:
            data["reminder"] = summary[(p.pk, y)]
    return data


@never_cache
@require_GET
def state(r):
    if not r.user.is_authenticated:
        return state_data(r)
    # PostgreSQL changes xmin whenever a row is rewritten, including revocations.
    # Only use this as a short-lived revalidation hint, never for authorization.
    t = now()
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT string_agg(id::text || ':' || xmin::text, ',' ORDER BY id)
            FROM cards_person WHERE owner_id = %s
        """, [r.user.pk])
        versions = cursor.fetchone()[0]
        # Reminder outcomes show in the overview, so they change the state too.
        cursor.execute("""
            SELECT string_agg(n.id::text || ':' || n.xmin::text, ',' ORDER BY n.id)
            FROM cards_notice n JOIN cards_person p ON p.id = n.person_id
            WHERE p.owner_id = %s
        """, [r.user.pk])
        versions = (versions, cursor.fetchone()[0])
        cursor.execute("""
            SELECT string_agg(o.id::text || ':' || o.xmin::text, ',' ORDER BY o.id)
            FROM cards_occasion o LEFT JOIN cards_person p ON p.id = o.person_id
            WHERE COALESCE(p.owner_id, o.account_id) = %s
        """, [r.user.pk])
        versions = (*versions, cursor.fetchone()[0])
        cursor.execute("""
            SELECT string_agg(e.id::text || ':' || e.xmin::text, ',' ORDER BY e.id)
            FROM cards_earlyreminder e JOIN cards_person p ON p.id = e.person_id
            WHERE p.owner_id = %s
        """, [r.user.pk])
        versions = (*versions, cursor.fetchone()[0])
        cursor.execute("""
            SELECT string_agg(f.id::text || ':' || f.xmin::text, ',' ORDER BY f.id)
            FROM cards_relation f JOIN cards_person p ON p.id = f.person_id
            WHERE p.owner_id = %s
        """, [r.user.pk])
        versions = (*versions, cursor.fetchone()[0])
        cursor.execute("""
            SELECT string_agg(e.id::text, ',' ORDER BY e.id)
            FROM cards_cardevent e JOIN cards_person p ON p.id = e.person_id
            WHERE p.owner_id = %s AND e.kind = 'shared'
        """, [r.user.pk])
        versions = (*versions, cursor.fetchone()[0])
        for table in ("cards_occasionlead", "cards_reminderchoice"):
            whose = "o.person_id" if table == "cards_occasionlead" else "COALESCE(c.person_id, o.person_id)"
            cursor.execute(f"""
                SELECT string_agg(c.id::text || ':' || c.xmin::text, ',' ORDER BY c.id)
                FROM {table} c LEFT JOIN cards_occasion o ON o.id = c.occasion_id
                LEFT JOIN cards_person p ON p.id = {whose}
                WHERE COALESCE(p.owner_id, o.account_id) = %s
            """, [r.user.pk])
            versions = (*versions, cursor.fetchone()[0])
        cursor.execute("""
            SELECT string_agg(s.id::text || ':' || s.xmin::text, ',' ORDER BY s.id)
            FROM cards_signer s LEFT JOIN cards_occasion o ON o.id = s.occasion_id
            LEFT JOIN cards_person p ON p.id = COALESCE(s.person_id, o.person_id)
            WHERE COALESCE(p.owner_id, o.account_id) = %s
        """, [r.user.pk])
        versions = (*versions, cursor.fetchone()[0])
    if not r.META.get("CSRF_COOKIE"):
        get_token(r)  # Bind the first response to the cookie it will set.
    identity = (r.user.pk, r.user.username, r.user.is_superuser,
                statistics.allowed(r.user), r.META.get("CSRF_COOKIE"), versions,
                traditions.hidden(r.user))

    def tag(until):
        signature = salted_hmac("state-v2", repr((identity, until)), algorithm="sha256")
        return f'"{until}-{signature.hexdigest()}"'

    supplied = r.headers.get("If-None-Match", "")
    match = re.fullmatch(r'"([0-9]{1,12})-[0-9a-f]{64}"', supplied)
    if match:
        until = int(match[1])
        if t.timestamp() < until and secrets.compare_digest(supplied, tag(until)):
            return HttpResponseNotModified(headers={"ETag": supplied})
    summary = summaries(r.user, t)
    people = [show(p, t, True, summary) for p in people_of(r.user)]
    own = occasions.without_person(r.user, t)
    # The next occurrence, message and link can change without a database write.
    until = int(t.timestamp()) + 900
    dated = [*people, *(o for o in (*own, *(o for p in people for o in p["occasions"])) if not o["past"])]
    for item in dated:
        until = min(until, int(datetime.fromisoformat(item["expires"]).timestamp()))
    response = state_data(r, people, own)
    response["ETag"] = tag(until)
    return response


def state_data(r, people=None, own=None, **extra):
    t = now()
    if own is None:
        own = occasions.without_person(r.user, t) if r.user.is_authenticated else []
    return JsonResponse(
        dict(
            csrf=get_token(r),
            user=r.user.get_username(),
            canViewStats=statistics.allowed(r.user),
            isAdmin=bool(r.user.is_authenticated and r.user.is_active and r.user.is_superuser),
            key=os.getenv("VAPID_PUBLIC", ""),
            **extra,
            publicCardOrigin=settings.PUBLIC_CARD_ORIGIN if r.user.is_authenticated else "",
            people=people if people is not None else [
                show(p, t, True, summary)
                for summary in [summaries(r.user, t)]
                for p in people_of(r.user)
            ]
            if r.user.is_authenticated
            else [],
            # Those of a person are with the person.
            occasions=own,
            holidays=occasions.holidays(t) if r.user.is_authenticated else [],
            hiddenHolidays=traditions.hidden(r.user) if r.user.is_authenticated else [],
            features=features.released(r.user),
        )
    )


def string(d, k, n):
    v = d[k]
    if not isinstance(v, str) or not v.strip() or len(v) > n or "\0" in v:
        raise ValueError
    return v


def valid_card(d):
    """The person and year behind a full, current card link, or None."""
    s = string(d, "link", 100)
    if not re.fullmatch(r"[1-9]\d{0,17}\.\d{4}\.[0-9a-f]{64}", s):
        return None
    p = Person.objects.filter(pk=int(s.split(".")[0]), owner__is_active=True).first()
    if not p:
        return None
    t = now()
    y, start, end = occurrence(p, t)
    if not secrets.compare_digest(token(p, y), s) or not start <= t < end:
        return None
    return p, y, t


@sensitive_variables("d")
def register(r, d):
    """Create an ordinary account from a single-use invite and sign it in."""
    if set(d) != {"invite", "username", "password"}:
        return error()
    code = string(d, "invite", 64)
    if not re.fullmatch(r"[A-Za-z0-9_-]{43}", code):
        return JsonResponse({"error": "Diese Einladung ist ungültig oder abgelaufen."}, status=404)
    password = d["password"]
    if not isinstance(password, str) or not 12 <= len(password) <= 256:
        return JsonResponse({"error": "Das Passwort muss 12 bis 256 Zeichen lang sein."}, status=400)
    try:
        with transaction.atomic():
            invite = (invites.usable().select_for_update(of=("self",))
                      .filter(digest=hashlib.sha256(code.encode()).hexdigest()).first())
            if not invite:
                return JsonResponse({"error": "Diese Einladung ist ungültig oder abgelaufen."}, status=404)
            user = User(username=string(d, "username", 150).strip(),
                        is_active=True, is_staff=False, is_superuser=False)
            user.full_clean(exclude=["password"])
            validate_password(password, user=user)
            user.set_password(password)
            user.save()
            invite.used_by, invite.used = user, now()
            invite.save(update_fields=["used_by", "used"])
    except ValidationError:
        return JsonResponse({"error": "Benutzername vergeben oder ungültig, oder das Passwort ist zu einfach."}, status=400)
    except IntegrityError:
        return JsonResponse({"error": "Dieser Benutzername ist bereits vergeben."}, status=409)
    auth.login(r, user, backend="django.contrib.auth.backends.ModelBackend")
    return state_data(r)


def number(d, k, lo, hi):
    v = d[k]
    if type(v) != int or not lo <= v <= hi:
        raise ValueError
    return v


@never_cache
@require_POST
@sensitive_post_parameters()
def action(r, op):
    if r.content_type != "application/json":
        return error(415)
    try:
        d = json.loads(r.body)
        if not isinstance(d, dict):
            return error()
        if op in ("card", "card-interest"):
            if isinstance(d.get("link"), str) and d["link"].startswith("o"):
                # Occasion cards are not part of the statistics.
                shown = occasions.public_card(string(d, "link", 100)) if op == "card" else None
                return JsonResponse(shown) if shown else error(404)
            found = valid_card(d)
            if not found:
                return error(404)
            p, y, t = found
            # Counted once per card and year; nothing about the reader is kept.
            CardEvent.objects.get_or_create(
                person=p, year=y, kind="opened" if op == "card" else "interest")
            return JsonResponse(show(p, t) if op == "card" else {"ok": True})
        if op == "register":
            return register(r, d)
        if op == "login":
            username, password = string(d, "username", 150), string(d, "password", 256)
            refusal = limit.sign_in_exceeded(username)
            if refusal:
                return refusal
            user = auth.authenticate(r, username=username, password=password)
            if not user:
                return error(401)
            auth.login(r, user)
            return state_data(r)
        if not r.user.is_authenticated:
            return error(401)
        if op == "share-count":
            return statistics.record(d, r.user)
        if op == "logout":
            auth.logout(r)
        elif op in ("save", "delete", "revoke"):
            if op == "save" and "id" not in d:
                p = Person(owner=r.user)
            else:
                p = Person.objects.get(pk=number(d, "id", 1, 10**18), owner=r.user)
            if op == "delete":
                p.delete()
            elif op == "revoke":
                p.salt = uuid.uuid4()
                p.save(update_fields=["salt"])
            else:
                if p.pk and "occurrenceYear" in d and d["occurrenceYear"] != occurrence(p, now())[0]:
                    return JsonResponse({"error": "Der Geburtstag ist inzwischen vorbei. "
                                         "Bitte zurückgehen und die Person erneut öffnen."}, status=409)
                day, month = number(d, "day", 1, 31), number(d, "month", 1, 12)
                date(2000, month, day)
                zone = time_zone(string(d, "zone", 64))
                name = string(d, "name", 80).strip()
                days, remind = early.wanted(d), choices.wanted(d)
                signers = senders.wanted(d)
                voice, relation = relations.wanted(d)
                was = Person(pk=p.pk, owner=r.user, name=p.name, day=p.day, month=p.month)
                moved = bool(p.pk) and (p.day, p.month) != (day, month)
                before = (reminders.day_key(p), occurrence(p, now())[0]) if p.pk else None
                new_zone = bool(p.pk) and p.zone != zone
                rezoned = new_zone and not moved
                if (p.day, p.month, p.zone, p.name) != (day, month, zone, name):
                    p.salt = uuid.uuid4()
                p.name, p.day, p.month, p.zone = name, day, month, zone
                for field, value in voice.items():
                    setattr(p, field, value)
                year, _, expiry = occurrence(p, now())
                mode = d.get("rotation", p.rotation)
                if not isinstance(mode, str) or mode not in ("fixed", *CYCLES):
                    return error()
                theme = string(d, "theme", 20)
                if theme not in CYCLES.get(mode, ALL_THEMES_2):
                    return error()
                p.theme = theme
                p.rotation = mode
                p.rotation_start = None if mode == "fixed" else year
                p.headline = string(d, "headline", 90).strip() if d.get("headline") else ""
                p.message = string(d, "message", 1200) if d.get("message") else ""
                if signers is not None:
                    p.signature = senders.summary(signers)
                else:
                    p.signature = " ".join(string(d, "signature", 60).split()) if d.get("signature") else ""
                p.message_until = expiry if p.message or p.headline or p.signature else None
                after = reminders.day_key(p)
                old, since = (before[0], min(before[1], year)) if before else (after, year)
                # All or nothing: a refused change must not cost the history, and
                # the worker must not see the old date without what was sent for it.
                with transaction.atomic():
                    refusal = relations.twice(was, name, day, month)
                    if refusal:
                        return refusal
                    p.save()
                    relations.store(p, relation)
                    senders.store(p, signers)
                    if moved:
                        reminders.moved(Notice.objects.filter(person=p, year__gte=since), old, after)
                    elif rezoned:
                        # Same birthday, corrected place: plan open and failed
                        # reminders afresh, but never repeat one already sent.
                        Notice.objects.filter(person=p, year__gte=year).exclude(
                            status__in=("sending", "delivered")).delete()
                    if new_zone:
                        occasions.rezoned(p, now())
                    early.save(p, days, old, since, new_zone)
                    choices.store(p, remind, now())
        elif op in ("push-status", "push-test", "push-reschedule"):
            if op == "push-test":
                failure = accounts.denied(r)
                if failure:
                    return failure
            device = Device.objects.filter(owner=r.user, endpoint=string(d, "endpoint", 2048)).first()
            if op == "push-reschedule":
                if not device:
                    return JsonResponse({"error": "Erinnerungen auf diesem Gerät zuerst aktivieren."}, status=404)
                planned = reminders.reschedule(device, reminders.subjects(r.user), now())
                return push_status(r.user, device, planned=planned)
            if op == "push-status":
                return push_status(r.user, device)
            if not device:
                return JsonResponse({"error": "Erinnerungen auf diesem Gerät zuerst aktivieren."}, status=404)
            try:
                webpush(subscription_info=dict(endpoint=device.endpoint, keys=subscription_keys(device)),
                        data="test", vapid_private_key=os.environ["VAPID_PRIVATE"],
                        vapid_claims={"sub": "mailto:" + os.environ["CONTACT"]},
                        ttl=60, timeout=10)
            except WebPushException as exc:
                if exc.response is not None and exc.response.status_code in (404, 410):
                    device.delete()
                    return JsonResponse({"error": "Die Anmeldung ist abgelaufen. Erinnerungen bitte erneut aktivieren."}, status=410)
                return JsonResponse({"error": "Push-Dienst nicht erreichbar. Bitte später erneut versuchen."}, status=502)
            except Exception:
                return JsonResponse({"error": "Test konnte nicht versendet werden. Bitte Serverkonfiguration prüfen."}, status=503)
            return JsonResponse({"sent": True})
        elif op in ("device", "disable", "sync"):
            ep = string(d, "endpoint", 2048)
            devices = Device.objects.filter(owner=r.user, endpoint=ep)
            if op == "disable":
                devices.delete()
            else:
                zone = time_zone(string(d, "zone", 64))
                if op == "sync":
                    devices.update(zone=zone)
                    for device in devices:
                        if "sw" in d and device.keys.get("sw") != number(d, "sw", 1, 1000):
                            device.keys["sw"] = d["sw"]
                            device.save(update_fields=["keys"])
                        reminders.replan(device, now())
                    # The push service may have ended the subscription; then the
                    # app tells this device instead of leaving it silent.
                    return state_data(r, pushActive=bool(devices))
                else:
                    if not re.fullmatch(
                        r"https://(?:fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)/[A-Za-z0-9_:/=.?&%+-]+",
                        ep,
                    ):
                        return error()
                    keys = {k: string(d["keys"], k, 128) for k in ("auth", "p256dh")}
                    if type(d.get("showName", False)) is not bool:
                        return error()
                    if d.get("showName"):
                        keys["showName"] = True
                    if "sw" in d:
                        keys["sw"] = number(d, "sw", 1, 1000)
                    if d["mode"] not in ("smart", "local", "recipient"):
                        return error()
                    if known := devices.first():
                        # The service worker may take too long to answer. Without
                        # its version this device would lose all occasions.
                        keys = {k: v for k, v in known.keys.items() if k == "sw"} | keys
                    if (
                        Device.objects.filter(endpoint=ep)
                        .exclude(owner=r.user)
                        .exists()
                    ):
                        return error()
                    device, new = devices.update_or_create(
                        owner=r.user,
                        endpoint=ep,
                        defaults=dict(
                            keys=keys,
                            zone=zone,
                            hour=number(d, "hour", 0, 23),
                            mode=d["mode"],
                        ),
                    )
                    # Reminders not sent yet follow the new time on their own;
                    # ones asked for again move with it. Sent ones stay sent.
                    reminders.replan(device, now())
                    if new:
                        reminders.begin(device, reminders.subjects(r.user), now())
        else:
            return error(404)
        return state_data(r)
    except Person.DoesNotExist:
        return error(404)
    except (
        ValueError,
        TypeError,
        KeyError,
        RecursionError,
        OverflowError,
        ZoneInfoNotFoundError,
    ):
        return error()


def push_status(user, device, **extra):
    """This device's settings and today's reminders. Never includes keys or endpoints."""
    t = now()
    items = reminders.subjects(user) if device else []
    beat = WorkerState.objects.filter(pk=1).values_list("beat", flat=True).first()
    return JsonResponse(dict(
        active=bool(device), hour=device.hour if device else None,
        mode=device.mode if device else None,
        showName=bool(device and device.keys.get("showName") is True),
        # Until this device has loaded the new service worker, occasions stay silent.
        occasionsReady=bool(device and reminders.understands(device, Occasion)),
        earlyReady=bool(device and reminders.understands(device, EarlyReminder)),
        leadReady=bool(device and reminders.understands(device, OccasionLead)),
        today=reminders.today(device, items, t) if device else [],
        next=reminders.upcoming(device, items, t) if device else None,
        missed=reminders.missed(device, t) if device else [],
        # Without a recent heartbeat nothing is sent, so the app must not promise it.
        senderDown=beat is None or t - beat > reminders.SENDER_LIMIT,
        now=t.isoformat(), **extra,
    ))


@csrf_exempt
@never_cache
@require_POST
def push_receipt(r):
    """The service worker confirms that a reminder push reached the device.

    Authorized only by the signed token inside the encrypted push, so it needs
    no session or CSRF token. It stores a time, nothing about the device or
    reader, and never claims that the notification was seen or read.
    """
    if r.content_type != "application/json" or len(r.body) > 256:
        return error(415)
    try:
        d = json.loads(r.body)
        n = reminders.check_receipt(d.get("r") if isinstance(d, dict) else None)
    except (ValueError, RecursionError):
        return error()
    if not n:
        return error(404)
    reminders.confirm(n, now())
    return JsonResponse({"ok": True})


@never_cache
@require_GET
def csrf(r):
    return JsonResponse({"csrf": get_token(r)})


urlpatterns = [
    path("api/admin/statistics", statistics.summary),
    path("api/admin/users", accounts.users),
    path("api/admin/feedback", feedback.inbox),
    path("api/admin/<str:operation>", accounts.change),
    path("api/account/export", own_account.export),
    path("api/account/<str:operation>", own_account.change),
    path("api/occasions/<str:operation>", occasions.change),
    path("api/people/import", people_import.add),
    path("api/feedback", feedback.own),
    path("api/feedback/<str:operation>", feedback.change),
    path("api/invites", invites.own),
    path("api/invites/<str:operation>", invites.change),
    path("api/traditions", traditions.change),
    path("api/csrf", csrf),
    path("api/state", state),
    path("api/push-receipt", push_receipt),
    path("api/<str:op>", action),
]
