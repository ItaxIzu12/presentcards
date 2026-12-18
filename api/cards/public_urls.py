"""Only a CSRF handshake and signed, time-limited card retrieval are public."""
from django.urls import path
from django.views.decorators.http import require_POST
from .views import action, csrf


@require_POST
def card(request):
    return action(request, "card")


urlpatterns = [
    path("api/csrf", csrf),
    path("api/card", card),
]
