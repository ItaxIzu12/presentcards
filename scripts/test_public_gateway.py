"""HTTP integration check against isolated containers started by test.sh.

Never run against a real database: this creates disposable fixtures.
"""
import http.cookiejar
import json
import time
import urllib.error
import urllib.request
import uuid
from datetime import timedelta

import wsgi
from django.contrib.auth.models import User
from django.utils.timezone import now
from cards.calendar import occasion_token, occurrence, token
from cards.models import Occasion, Person


class Browser:
    def __init__(self, base):
        self.base = base
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))

    def request(self, path, data=None, method=None, headers=None):
        defaults = {"Host": "cards.example.com:8443", "X-Forwarded-Proto": "https"}
        if headers:
            defaults.update(headers)
        body = None
        if data is not None:
            body = json.dumps(data).encode()
            defaults["Content-Type"] = "application/json"
        req = urllib.request.Request(self.base + path, data=body, method=method, headers=defaults)
        try:
            response = self.opener.open(req, timeout=5)
        except urllib.error.HTTPError as error:
            response = error
        return response.status, response.read(), response.headers


def wait(browser, path):
    for _ in range(40):
        try:
            status, _, _ = browser.request(path)
            if status == 200:
                return
        except (OSError, urllib.error.URLError):
            pass
        time.sleep(0.5)
    raise AssertionError(f"Service did not become ready: {path}")


guest = Browser("http://public-web")
private = Browser("http://private-api:8000")
wait(guest, "/")
wait(private, "/api/state")

user = User.objects.create_user("gateway-test", password="gateway-test-password")
moment = now()
person = Person.objects.create(
    owner=user, name="Gateway Test", month=moment.month, day=moment.day, zone="UTC",
    theme="onyx", headline="For you", message="Private greeting",
    message_until=moment + timedelta(days=1),
)
year = occurrence(person, moment)[0]
link = token(person, year)

status, body, _ = guest.request("/")
assert status == 200 and b'data-public-card="true"' in body
assert b'rel="manifest"' not in body
assert b'src="/card.js"' in body and b'app.js' not in body
# Everything the public card page loads, including theme textures from style.css.
for path in ("/card.js", "/style.css", "/logo.svg", "/192.png", "/letter.svg", "/marble.svg", "/paper.webp",
             "/fraunces.woff2", "/dm-sans.woff2", "/great-vibes.woff2",
             "/caveat.woff2", "/sacramento.woff2",
             "/fraunces-ext.woff2", "/dm-sans-ext.woff2", "/great-vibes-ext.woff2",
             "/caveat-ext.woff2", "/sacramento-ext.woff2",
             "/legal.css", "/datenschutz.html", "/impressum.html"):
    assert guest.request(path)[0] == 200, path
for path in ("/api/state", "/api/login", "/api/save", "/api/delete", "/api/revoke",
             "/api/device", "/api/sync", "/api/disable", "/api/logout", "/admin/",
             "/api/push-status", "/api/push-test", "/api/push-reschedule", "/api/push-receipt", "/api/admin/statistics", "/api/share-count", "/api/admin/users", "/api/admin/create", "/api/admin/status", "/api/admin/password",
             "/api/account/export", "/api/account/password", "/api/account/delete",
             "/api/occasions/save", "/api/occasions/delete", "/api/occasions/renew", "/api/people/import",
             "/app.js", "/bell.svg", "/user-round.svg", "/download.svg", "/users-round.svg", "/trash-2.svg", "/theme.js",
             "/sw.js", "/manifest.webmanifest", "/.env", "/api/card/", "/api/csrf/"):
    for method in ("GET", "POST"):
        assert guest.request(path, method=method)[0] == 404, (path, method)

assert guest.request("/api/card")[0] == 404
assert guest.request("/api/csrf", method="POST")[0] == 404
status, body, headers = guest.request("/api/csrf")
assert status == 200
csrf = json.loads(body)["csrf"]
cookie = next(c for c in guest.cookies if c.name == "presentcards_public_csrf")
assert cookie.secure
# The integration transport is container-local HTTP. Emulate the browser's HTTPS cookie.
auth_headers = {"Origin": "https://cards.example.com:8443", "X-CSRFToken": csrf,
                "Cookie": f"{cookie.name}={cookie.value}; sessionid=ignored-private-session"}
status, body, headers = guest.request("/api/card", {"link": link}, headers=auth_headers)
assert status == 200, (status, body)
card = json.loads(body)
assert set(card) == {"name", "theme", "headline", "message", "signature", "senders", "expires"}
assert card["message"] == "Private greeting"
assert "no-store" in headers.get("Cache-Control", "")
assert headers.get("Referrer-Policy") == "no-referrer"
assert guest.request("/api/card", {"link": link})[0] == 403
assert guest.request("/api/card", {"link": link}, headers={**auth_headers, "Origin": "https://evil.example"})[0] == 403
# Links sent before a move name the old address. It still opens them, no other does.
for host, expected in (("old.example.com:8443", 200), ("evil.example", 403)):
    moved = {**auth_headers, "Host": host, "Origin": "https://" + host}
    assert guest.request("/api/card", {"link": link}, headers=moved)[0] == expected, host

person.salt = uuid.uuid4()
person.save(update_fields=["salt"])
assert guest.request("/api/card", {"link": link}, headers=auth_headers)[0] == 404
assert guest.request("/api/card", {"link": token(person, year)}, headers=auth_headers)[0] == 200

# An occasion card comes through the same door, with its own kind of link.
day = moment.date()
occasion = Occasion.objects.create(
    person=person, kind="custom", label="Private label", day=day.day, month=day.month,
    theme="horizon", recipient="Gateway Pair",
)
occasion_link = occasion_token(occasion, occurrence(occasion, moment)[0])
status, body, _ = guest.request("/api/card", {"link": occasion_link}, headers=auth_headers)
assert status == 200, (status, body)
card = json.loads(body)
assert set(card) == {"kind", "name", "theme", "language", "plural", "formal", "we", "headline", "message", "closing", "signature", "senders", "expires"}, set(card)
assert card["name"] == "Gateway Pair" and b"Private label" not in body
assert guest.request("/api/card-interest", {"link": occasion_link}, headers=auth_headers)[0] == 404
assert guest.request("/api/card", {"link": occasion_link[1:]}, headers=auth_headers)[0] == 404

status, body, _ = private.request("/api/state")
private_csrf = json.loads(body)["csrf"]
private_cookie = next(c for c in private.cookies if c.name == "csrftoken")
private_headers = {"Origin": "https://cards.example.com:8443", "X-CSRFToken": private_csrf,
                   "Cookie": f"{private_cookie.name}={private_cookie.value}"}
status, body, headers = private.request("/api/login", {"username": "gateway-test", "password": "gateway-test-password"}, headers=private_headers)
assert status == 200, (status, body)
state = json.loads(body)
assert state["publicCardOrigin"] == "https://cards.example.com:8443"
assert state["people"][0]["name"] == "Gateway Test"

# Even bypassing the public gateway does not expose a management route.
public_api = Browser("http://public-api:8000")
for path in ("/api/state", "/api/login", "/api/save", "/api/delete", "/api/push-status",
             "/api/push-reschedule", "/api/push-receipt",
             "/api/account/export", "/api/account/password", "/api/account/delete",
             "/api/occasions/save", "/api/occasions/delete", "/api/occasions/renew", "/api/people/import"):
    assert public_api.request(path)[0] == 404, path

person.delete()
user.delete()
print("Public gateway: signed card works; private routes, session access, invalid tokens and CSRF bypasses blocked.")
print("Private management: login, birthday list and public sharing origin verified.")
