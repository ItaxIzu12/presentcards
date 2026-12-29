"""Request limits per visitor and per account, counted in the database.

The visitor's address comes from Caddy in X-Real-IP. Caddy only takes it from
X-Forwarded-For where that header can only come from the local Tailscale
(Caddyfile.public and the private Caddyfile), otherwise from the connection.
"""
import ipaddress
import time

from django.conf import settings
from django.db import connection
from django.http import JsonResponse
from django.utils.crypto import salted_hmac

# Password attempts per minute, no matter how many addresses they come from.
# More than one visitor may make, so a single stranger cannot lock out an account.
SIGN_IN_PER_ACCOUNT = 10
# Password confirmations of a signed-in account.
CONFIRM_PER_ACCOUNT = 5


def visitor(address):
    """One key per visitor. IPv6 connections own at least a whole /64 network."""
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address
    if ip.version == 6 and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    if ip.version == 6:
        return str(ipaddress.ip_network((ip, 64), strict=False))
    return str(ip)


def bucket(scope, who, minute):
    """Only this keyed digest is stored, never the address or username."""
    return salted_hmac(getattr(settings, "RATE_LIMIT_NAMESPACE", "") + scope,
                       who + ":" + str(minute), algorithm="sha256").hexdigest()


def exceeded(scope, who, cap):
    """Count one attempt. Returns the 429 answer once there are more than cap."""
    now = int(time.time())
    with connection.cursor() as c:
        c.execute(
            """INSERT INTO cards_bucket (key,minute,hits) VALUES (%s,%s,1)
    ON CONFLICT (key) DO UPDATE SET hits=cards_bucket.hits+1 RETURNING hits""",
            [bucket(scope, who, now // 60), now // 60],
        )
        if c.fetchone()[0] <= cap:
            return None
    return JsonResponse({"error": "Zu viele Anfragen"}, status=429,
                        headers={"Retry-After": str(60 - now % 60)})


def sign_in_exceeded(username):
    # Counted for unknown names as well, so the answer reveals nothing.
    return exceeded("login-account", username.strip().casefold(), SIGN_IN_PER_ACCOUNT)


def confirm_exceeded(user):
    return exceeded("confirm-account", str(user.pk), CONFIRM_PER_ACCOUNT)


def scopes(r):
    yield "all", 120
    if r.path in ("/api/login", "/api/register") or (
            r.path.startswith(("/api/admin/", "/api/account/")) and r.method == "POST"):
        yield "login", 5
    elif r.path == "/api/people/import":
        yield "people-import", 30
    elif r.path in ("/api/feedback/send", "/api/invites/create"):
        yield "feedback", 5
    elif r.path == "/api/push-test":
        yield "push-test", 3
    elif r.path == "/api/push-reschedule":
        yield "push-reschedule", 6
    elif r.path == "/api/push-receipt":
        yield "push-receipt", 30
    elif r.path in ("/api/card", "/api/card-interest"):
        yield "card", 30


class Limit:
    def __init__(self, get_response):
        self.next = get_response

    def __call__(self, r):
        who = visitor(r.META.get("HTTP_X_REAL_IP", r.META.get("REMOTE_ADDR", "")))
        for scope, cap in scopes(r):
            refusal = exceeded(scope, who, cap)
            if refusal:
                return refusal
        return self.next(r)
