from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import Count, Exists, F, OuterRef, Q
from django.http import JsonResponse
from django.utils.timezone import now
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from .accounts import denied
from .calendar import ALL_THEMES_3
from .calendar import occurrence
from . import invites
from .models import CardEvent, Device, Invite, Notice, Occasion, Person, StatisticsOwner, ThemeTotal, WorkerState

# Phase-one figures look at a rolling window, so a test period reads cleanly.
WINDOW = timedelta(days=90)


def allowed(user):
    return bool(user.is_authenticated and user.is_active and user.is_superuser
                and StatisticsOwner.objects.filter(pk=1, owner=user).exists())


def record(data, user):
    theme, kind, card = data.get("theme"), data.get("kind"), data.get("id")
    if (not {"theme", "kind"} <= set(data) <= {"theme", "kind", "id"}
            or theme not in ALL_THEMES_3 or kind not in ("shared", "copied")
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
        invitesOpen=invites.usable().count(),
        invitesUsed=Invite.objects.filter(used__isnull=False).count(),
    )


def journey():
    """How far accounts got: from signing up to a second card. Sums, nothing per account.

    Read from what is stored anyway. No clicks, no visits, no times are recorded for it.
    Administrators are left out, and only birthday cards leave a mark when shared.
    """
    people = User.objects.filter(is_active=True, is_staff=False, is_superuser=False)
    cards = CardEvent.objects.filter(person__owner=OuterRef("pk"), kind="shared")
    return dict(
        accounts=people.count(),
        started=people.filter(Exists(Person.objects.filter(owner=OuterRef("pk")))
                              | Exists(Occasion.objects.filter(account=OuterRef("pk")))).count(),
        reminded=people.filter(Exists(Device.objects.filter(owner=OuterRef("pk")))).count(),
        shared=people.filter(Exists(cards)).count(),
        again=people.annotate(n=Count("person__cardevent", filter=Q(person__cardevent__kind="shared")))
        .filter(n__gte=2).count(),
    )


def median(values):
    values = sorted(values)
    return values[len(values) // 2] if values else None


def delivery():
    """Push reliability over 30 days: counts and delays only, no names or endpoints.

    "handedOver" means a push service accepted the message. "received" counts
    service worker confirmations; neither proves that anyone read it.
    """
    since = now() - timedelta(days=30)
    notices = Notice.objects.filter(Q(due_at__gte=since) | Q(delivered__gte=since))
    by_status = dict(notices.values("status").annotate(n=Count("pk")).values_list("status", "n"))
    # A reminder asked for again keeps its old handover time until it is resent.
    rows = list(notices.filter(status="delivered").exclude(delivered=None).values_list("due_at", "delivered", "received", "attempts"))
    delays = [max(0, int((d - due).total_seconds())) for due, d, _, _ in rows if due]
    receive = [max(0, int((r - d).total_seconds())) for _, d, r, _ in rows if r]
    errors = dict(notices.exclude(error="").values("error").annotate(n=Count("pk")).values_list("error", "n"))
    worker = WorkerState.objects.filter(pk=1).first()
    return dict(
        days=30,
        handedOver=by_status.get("delivered", 0),
        pending=sum(by_status.get(k, 0) for k in ("scheduled", "sending", "retry")),
        failed=by_status.get("failed", 0),
        expired=by_status.get("expired", 0),
        retried=sum(1 for row in rows if row[3] > 1),
        medianDelay=median(delays),
        maxDelay=max(delays) if delays else None,
        received=len(receive),
        medianReceive=median(receive),
        errors=errors,
        invalidSubscriptions=worker.invalid_subscriptions if worker else 0,
        workerBeat=worker.beat.isoformat() if worker and worker.beat else None,
        workerStarted=worker.started.isoformat() if worker and worker.started else None,
        workerOutages=worker.outages if worker else 0,
        workerLongestGap=worker.longest_gap if worker else 0,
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
        phase=phase_one(), journey=journey(), delivery=delivery(),
    ))
