"""Invitations: single-use sign-up links, from administrators or released accounts.

Recommending Sealday is voluntary. There is no reward, nobody is asked to do it,
and the app sends nothing: the user hands the link on. Only its digest is stored.
"""
import hashlib
import json
import secrets
from datetime import timedelta

from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST

from . import features
from .models import Invite

DAYS = 14
PER_ACCOUNT = 3  # used ones and open ones together


def problem(text, status=400):
    return JsonResponse({"error": text}, status=status)


def create(user):
    """Returns the invite and its code. The code is shown once and never stored."""
    code = secrets.token_urlsafe(32)
    invite = Invite.objects.create(
        digest=hashlib.sha256(code.encode()).hexdigest(), created_by=user, expires=now() + timedelta(days=DAYS))
    return invite, code


def usable():
    """Invites that still open an account. A blocked account cannot let anyone in."""
    return Invite.objects.filter(used__isnull=True, expires__gt=now()).exclude(created_by__is_active=False)


def show(user):
    # Who came is not told: the one invited may keep that private.
    mine = Invite.objects.filter(created_by=user).filter(Q(used__isnull=False) | Q(expires__gt=now())).order_by("pk")
    return dict(most=PER_ACCOUNT, left=max(0, PER_ACCOUNT - len(mine)),
                invites=[dict(id=i.pk, created=i.created, expires=i.expires, used=i.used is not None) for i in mine])


@never_cache
@require_GET
def own(request):
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    return JsonResponse(show(request.user))


@never_cache
@require_POST
def change(request, operation):
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    if operation not in ("create", "revoke"):
        return problem("Nicht gefunden.", 404)
    if request.content_type != "application/json":
        return problem("JSON erforderlich.", 415)
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict) or set(data) != ({"id"} if operation == "revoke" else set()):
            raise ValueError
        if operation == "revoke":
            if type(data["id"]) is not int:
                raise ValueError
            if not Invite.objects.filter(pk=data["id"], created_by=request.user, used__isnull=True).delete()[0]:
                return problem("Diese Einladung ist schon benutzt oder zurückgezogen.", 404)
            return JsonResponse(show(request.user))
        with transaction.atomic():
            # Two requests at once must not both take the last one.
            user = User.objects.select_for_update().get(pk=request.user.pk)
            if not features.allowed(user, "invite"):
                return problem("Dein Konto kann keine Einladungen vergeben.", 403)
            if not show(user)["left"]:
                return problem("Du hast alle Einladungen vergeben.", 409)
            _, code = create(user)
        return JsonResponse(dict(show(user), invite=code))
    except (ValueError, TypeError, KeyError, RecursionError, OverflowError):
        return problem("Bitte Eingaben prüfen.")
