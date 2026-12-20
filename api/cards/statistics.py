from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import Count, F, Q
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from .accounts import denied
from .calendar import ALL_THEMES_2
from .models import Device, Person, StatisticsOwner, ThemeTotal


def allowed(user):
    return bool(user.is_authenticated and user.is_active and user.is_superuser
                and StatisticsOwner.objects.filter(pk=1, owner=user).exists())


def record(data):
    theme, kind = data.get("theme"), data.get("kind")
    if set(data) != {"theme", "kind"} or theme not in ALL_THEMES_2 or kind not in ("shared", "copied"):
        return JsonResponse({"error": "Ungültige Aktion."}, status=400)
    ThemeTotal.objects.get_or_create(theme=theme)
    ThemeTotal.objects.filter(pk=theme).update(**{kind: F(kind) + 1})
    return JsonResponse({"ok": True})


@never_cache
@require_GET
def summary(request):
    failure = denied(request)
    if failure:
        return failure
    if not allowed(request.user):
        return JsonResponse({"error": "Kein Zugriff."}, status=403)
    counts = User.objects.aggregate(
        registered=Count("pk"),
        active=Count("pk", filter=Q(is_active=True, last_login__gte=now() - timedelta(days=30))),
    )
    themes = list(ThemeTotal.objects.annotate(total=F("shared") + F("copied"))
                  .order_by("-total", "theme").values("theme", "shared", "copied", "total"))
    return JsonResponse(dict(
        **counts, birthdays=Person.objects.count(),
        devices=Device.objects.filter(owner__is_active=True).count(),
        shared=sum(row["shared"] for row in themes),
        copied=sum(row["copied"] for row in themes), themes=themes,
    ))
