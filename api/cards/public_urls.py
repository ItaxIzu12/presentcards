"""Only a CSRF handshake and signed, time-limited card retrieval are public."""
from django.urls import path
from django.views.decorators.http import require_POST
from .views import action, csrf


@require_POST
def card(request):
    return action(request, "card")


@require_POST
def interest(request):
    return action(request, "card-interest")


urlpatterns = [
    path("api/csrf", csrf),
    path("api/card", card),
    path("api/card-interest", interest),
]
