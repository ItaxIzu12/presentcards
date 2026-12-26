"""Which holidays an account wants to see, chosen by hand.

Never guessed from a name, a language, a place or a time zone. Stored is only
what someone switched off, so a new holiday shows up for everybody alike. The
choice sorts what Sealday offers. It creates nothing, and cards that exist
stay as they are with their reminders.
"""
import json

from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST

from .celebrations import CELEBRATIONS, SHARED
from .models import HiddenHoliday

CHOICE = tuple(kind for kind in SHARED if not CELEBRATIONS[kind].get("retired"))


def hidden(user):
    return sorted(HiddenHoliday.objects.filter(owner=user).values_list("kind", flat=True))


@never_cache
@require_POST
def change(request):
    from .views import state_data  # views.py lists this route, so not at the top
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Bitte erneut anmelden."}, status=401)
    if request.content_type != "application/json":
        return JsonResponse({"error": "JSON erforderlich."}, status=415)
    try:
        data = json.loads(request.body)
        if (not isinstance(data, dict) or set(data) != {"kind", "on"} or data["kind"] not in CHOICE
                or type(data["on"]) is not bool):
            raise ValueError
    except (ValueError, TypeError, RecursionError):
        return JsonResponse({"error": "Bitte Eingaben prüfen."}, status=400)
    if data["on"]:
        HiddenHoliday.objects.filter(owner=request.user, kind=data["kind"]).delete()
    else:
        HiddenHoliday.objects.get_or_create(owner=request.user, kind=data["kind"])
    return state_data(request)
