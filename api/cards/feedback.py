"""Messages from users to the operator: ideas, problems, anything else.

Nothing is sent on its own, not even after an error. Technical details are
optional and the app shows them word for word before they leave the device.
"""
import json
from datetime import timedelta

from django.contrib.auth.models import User
from django.db import transaction
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST

from .accounts import denied
from .models import Feedback

KINDS = ("idea", "problem", "other")
MOST = 50  # per account, so nobody fills the database
KEPT = timedelta(days=365)  # after it was dealt with


def problem(text, status=400):
    return JsonResponse({"error": text}, status=status)


def row(f):
    return dict(id=f.pk, kind=f.kind, text=f.text, details=f.details, created=f.created, done=f.done)


def of(user):
    return [row(f) for f in Feedback.objects.filter(owner=user).order_by("-created", "-pk")]


def words(value, longest):
    if not isinstance(value, str) or len(value) > longest or "\0" in value:
        raise ValueError
    return value.strip()


@never_cache
@require_GET
def own(request):
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    return JsonResponse({"feedback": of(request.user)})


@never_cache
@require_GET
def inbox(request):
    return denied(request) or everything()


def everything():
    """Everything that came in, for administrators. Open messages first."""
    rows = Feedback.objects.select_related("owner").order_by("-created", "-pk")
    return JsonResponse({"feedback": [
        dict(row(f), user=f.owner.username) for f in sorted(rows, key=lambda f: f.done is not None)]})


@never_cache
@require_POST
def change(request, operation):
    if not request.user.is_authenticated:
        return problem("Bitte erneut anmelden.", 401)
    if operation not in ("send", "delete", "done"):
        return problem("Nicht gefunden.", 404)
    if request.content_type != "application/json":
        return problem("JSON erforderlich.", 415)
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError
        if operation == "send":
            return send(request.user, data)
        if set(data) != ({"id"} if operation == "delete" else {"id", "done"}) or type(data["id"]) is not int:
            raise ValueError
        if operation == "delete":
            if not Feedback.objects.filter(pk=data["id"], owner=request.user).delete()[0]:
                return problem("Nicht gefunden.", 404)
            return JsonResponse({"feedback": of(request.user)})
        refusal = denied(request)
        if refusal:
            return refusal
        if type(data["done"]) is not bool:
            raise ValueError
        if not Feedback.objects.filter(pk=data["id"]).update(done=now() if data["done"] else None):
            return problem("Nicht gefunden.", 404)
        return everything()
    except (ValueError, TypeError, KeyError, RecursionError, OverflowError):
        return problem("Bitte Eingaben prüfen.")


def send(user, data):
    if not {"kind", "text"} <= set(data) <= {"kind", "text", "details"} or data["kind"] not in KINDS:
        raise ValueError
    text, details = words(data["text"], 2000), words(data.get("details", ""), 500)
    if not text:
        raise ValueError
    with transaction.atomic():
        User.objects.select_for_update().get(pk=user.pk)  # two at once must not pass the limit
        if Feedback.objects.filter(owner=user).count() >= MOST:
            return problem("Du hast schon 50 Rückmeldungen gesendet. Lösche unter „Mein Konto“ eine ältere.", 409)
        Feedback.objects.create(owner=user, kind=data["kind"], text=text, details=details)
    return JsonResponse({"feedback": of(user)})


def tidy(t):
    """Called by the worker: what was dealt with long ago is not needed any more."""
    Feedback.objects.filter(done__lt=t - KEPT).delete()
