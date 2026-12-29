"""What signed-in users do with their own account: password, export, deletion."""
import json
import logging
from urllib.parse import urlsplit

from django.contrib import auth
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from django.views.decorators.http import require_GET, require_POST

from .accounts import end_sessions, erase
from .limit import confirm_exceeded
from . import choices, feedback, relations, senders, traditions
from .models import CardEvent, Device, EarlyNotice, EarlyReminder, HolidayNotice, Invite, LeadNotice, Notice, Occasion, OccasionLead, OccasionNotice, Person, Release


def problem(text, status=400):
    return JsonResponse({"error": text}, status=status)


@never_cache
@require_GET
def export(request):
    """Everything stored about this account, readable by people and programs.

    Left out are secrets that would let a finder act as the user: the password
    hash, push addresses and keys, and the salts behind the card links.
    """
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    user = request.user
    reminders, events, occasions, ahead = {}, {}, {}, {}

    def reminder(n):
        return dict(
            device=n.device_id, year=n.year, kind=n.kind.split("@")[0], status=n.status, attempts=n.attempts,
            dueAt=n.due_at, retryAt=n.retry_at, deliveredAt=n.delivered, receivedAt=n.received,
            error=n.error)

    for n in Notice.objects.filter(person__owner=user).order_by("year", "pk"):
        reminders.setdefault(n.person_id, []).append(reminder(n))
    leads = {e.occasion_id: dict(
        days=e.days, reminders=[reminder(n) for n in LeadNotice.objects.filter(lead=e).order_by("year", "pk")])
        for e in OccasionLead.objects.filter(occasion__in=Occasion.of(user))}
    for o in Occasion.of(user).select_related("choice").prefetch_related("signers").order_by("month", "day", "pk"):
        # Without a person the time zone is the occasion's own.
        occasions.setdefault(o.person_id, []).append(dict(
            **({} if o.person_id else dict(zone=o.own_zone)),
            id=o.pk, kind=o.kind, label=o.label, day=o.day, month=o.month, year=o.year, region=o.region,
            rule=o.rule, every=o.every, since=o.since,
            recipient=o.recipient, theme=o.theme, language=o.language, plural=o.plural, formal=o.formal, we=o.we, headline=o.headline,
            message=o.message, closing=o.closing, signature=o.signature, senders=senders.rows(o), messageUntil=o.message_until,
            early=leads.get(o.pk), remind=choices.show(o),
            reminders=[reminder(n) for n in OccasionNotice.objects.filter(occasion=o).order_by("year", "pk")]))
    for e in EarlyReminder.objects.filter(person__owner=user):
        ahead[e.person_id] = dict(
            days=e.days, reminders=[reminder(n) for n in EarlyNotice.objects.filter(early=e).order_by("year", "pk")])
    for e in CardEvent.objects.filter(person__owner=user).order_by("at"):
        events.setdefault(e.person_id, []).append(dict(year=e.year, kind=e.kind, at=e.at))
    return JsonResponse(dict(
        format="sealday-export", version=1, created=now(),
        account=dict(username=user.username, joined=user.date_joined, lastLogin=user.last_login),
        people=[dict(
            id=p.pk, name=p.name, day=p.day, month=p.month, zone=p.zone, theme=p.theme,
            rotation=p.rotation, rotationStart=p.rotation_start, headline=p.headline,
            message=p.message, signature=p.signature, senders=senders.rows(p), messageUntil=p.message_until,
            reminders=reminders.get(p.pk, []), cardEvents=events.get(p.pk, []),
            occasions=occasions.get(p.pk, []), early=ahead.get(p.pk), remind=choices.show(p), **relations.show(p),
        ) for p in Person.objects.filter(owner=user).select_related("relation", "choice").prefetch_related("signers").order_by("month", "day", "name", "pk")],
        occasions=occasions.get(None, []),
        hiddenHolidays=traditions.hidden(user),
        feedback=feedback.of(user),
        # Without the links, and without who used them.
        invites=[dict(created=i.created, expires=i.expires, used=i.used)
                 for i in Invite.objects.filter(created_by=user).order_by("pk")],
        releases=[dict(feature=f.feature, created=f.created) for f in Release.objects.filter(owner=user).order_by("pk")],
        devices=[dict(
            id=d.pk, pushService=urlsplit(d.endpoint).hostname, zone=d.zone, hour=d.hour,
            mode=d.mode, showName=d.keys.get("showName") is True,
            holidayReminders=[dict(reminder(n), holiday=n.holiday)
                              for n in HolidayNotice.objects.filter(device=d).order_by("year", "pk")],
        ) for d in Device.objects.filter(owner=user).order_by("pk")],
    ))


@never_cache
@require_POST
@sensitive_post_parameters()
@sensitive_variables("data", "current", "password")
def change(request, operation):
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    extra = {"password": "password", "delete": "confirm"}.get(operation)
    if not extra:
        return problem("Nicht gefunden.", 404)
    if request.content_type != "application/json":
        return problem("JSON erforderlich.", 415)
    try:
        data = json.loads(request.body)
    except (ValueError, RecursionError):
        return problem("Bitte Eingaben prüfen.")
    if not isinstance(data, dict) or set(data) != {"currentPassword", extra}:
        return problem("Bitte Eingaben prüfen.")
    current, value = data["currentPassword"], data[extra]
    if not isinstance(value, str) or not isinstance(current, str) or not 1 <= len(current) <= 256:
        return problem("Bitte Eingaben prüfen.")
    refusal = confirm_exceeded(request.user)
    if refusal:
        return refusal
    with transaction.atomic():
        # Locked, so a reset by an administrator cannot slip in between.
        user = User.objects.select_for_update().get(pk=request.user.pk)
        if not user.check_password(current):
            return problem("Dein aktuelles Passwort stimmt nicht.", 403)
        if operation == "delete":
            return remove(request, user, value)
        return set_password(request, user, value, current)


@sensitive_variables("password", "current")
def set_password(request, user, password, current):
    if not 12 <= len(password) <= 256:
        return problem("Das neue Passwort muss 12 bis 256 Zeichen lang sein.")
    if password == current:
        return problem("Das neue Passwort ist dasselbe wie bisher.")
    try:
        validate_password(password, user=user)
    except ValidationError:
        return problem("Das neue Passwort ist zu einfach oder deinem Benutzernamen zu ähnlich.")
    user.set_password(password)
    user.save(update_fields=["password"])
    # This browser stays signed in under a new session key. Push subscriptions
    # stay too: they are bound to the device, not to the password.
    auth.update_session_auth_hash(request, user)
    end_sessions(user, keep=request.session.session_key)
    logging.warning("Own account: user=%s operation=password", user.pk)
    return JsonResponse({"changed": True})


def remove(request, user, confirm):
    if user.is_staff or user.is_superuser:
        return problem("Administratorkonten sind hier vor dem Löschen geschützt.", 403)
    if confirm != user.username:
        return problem("Der eingegebene Benutzername stimmt nicht überein.")
    pk = user.pk
    auth.logout(request)
    erase(user)
    logging.warning("Own account: user=%s operation=delete", pk)
    return JsonResponse({"deleted": True})
