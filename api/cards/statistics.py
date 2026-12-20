from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import Count, F, Q
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from .accounts import denied
from .calendar import ALL_THEMES_2
from .calendar import occurrence
from .models import CardEvent, Device, Invite, Notice, Person, StatisticsOwner, ThemeTotal

# Phase-one figures look at a rolling window, so a test period reads cleanly.
WINDOW = timedelta(days=90)


def allowed(user):
    return bool(user.is_authenticated and user.is_active and user.is_superuser
                and StatisticsOwner.objects.filter(pk=1, owner=user).exists())


def record(data, user):
    theme, kind, card = data.get("theme"), data.get("kind"), data.get("id")
    if (not {"theme", "kind"} <= set(data) <= {"theme", "kind", "id"}
            or theme not in ALL_THEMES_2 or kind not in ("shared", "copied")
            or (card is not None and type(card) is not int)):
        return JsonResponse({"error": "Ungültige Aktion."}, status=400)
    ThemeTotal.objects.get_or_create(theme=theme)
    ThemeTotal.objects.filter(pk=theme).update(**{kind: F(kind) + 1})
    person = Person.objects.filter(pk=card, owner=user).first() if card else None
    if person:
        # Sharing and copying both hand the card on: one mark per card and year.
        CardEvent.objects.get_or_create(person=person, year=occurrence(person, now())[0], kind="shared")
    return JsonResponse({"ok": True})


def phase_one():
    since = now() - WINDOW
    events = dict(CardEvent.objects.filter(at__gte=since).values("kind")
                  .annotate(n=Count("pk")).values_list("kind", "n"))
    return dict(
        days=WINDOW.days,
        reminders=Notice.objects.filter(delivered__gte=since)
        .values("person", "year").distinct().count(),
        cardsShared=events.get("shared", 0),
        cardsOpened=events.get("opened", 0),
        interest=events.get("interest", 0),
        invitesOpen=Invite.objects.filter(used__isnull=True, expires__gt=now()).count(),
        invitesUsed=Invite.objects.filter(used__isnull=False).count(),
    )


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
        phase=phase_one(),
    ))
