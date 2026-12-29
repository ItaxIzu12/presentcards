"""No account can read or change anything of another account, on any route.

The lists below must name every route and every operation. A new one makes the
first two tests fail until someone decides here how it treats strangers.
"""
import ast
import inspect
import textwrap
from datetime import timedelta

from django.contrib.auth.models import User
from django.contrib.sessions.models import Session
from django.test import Client, TestCase
from django.utils.timezone import now

from . import public_urls, views
from .models import CardEvent, Device, EarlyNotice, EarlyReminder, Feedback, HiddenHoliday, HolidayNotice, Invite, LeadNotice, Notice, Occasion, OccasionLead, OccasionNotice, Person, Relation, Release, ReminderChoice, Signer
from .test_own_account import post, rows

PASSWORD = "Victim-Unique-Long-Passphrase-61!"
ROUTES = {
    "api/admin/statistics", "api/admin/users", "api/admin/<str:operation>",
    "api/account/export", "api/account/<str:operation>", "api/occasions/<str:operation>",
    "api/admin/feedback", "api/feedback", "api/feedback/<str:operation>", "api/invites", "api/invites/<str:operation>",
    "api/people/import", "api/traditions", "api/csrf", "api/state", "api/push-receipt", "api/<str:op>",
}
# Work without a session: they need a password, an invite or a signed link.
GUEST = {"login", "register", "card", "card-interest"}
OWN = {"save", "delete", "revoke", "share-count", "logout", "device", "sync", "disable",
       "push-status", "push-reschedule", "push-test"}
ADMIN = ("create", "status", "password", "delete", "invite", "invite-revoke", "feature")


def operations():
    """Every operation name that action() compares with."""
    names = set()
    for node in ast.walk(ast.parse(textwrap.dedent(inspect.getsource(views.action)))):
        if isinstance(node, ast.Compare) and isinstance(node.left, ast.Name) and node.left.id == "op":
            names |= {c.value for c in ast.walk(node) if isinstance(c, ast.Constant)}
    return names


class IsolationTests(TestCase):
    def setUp(self):
        t = now()
        self.victim = User.objects.create_user("victim", password=PASSWORD)
        self.person = Person.objects.create(
            owner=self.victim, name="Geheime Mira", day=t.day, month=t.month, zone="UTC", theme="onyx",
            headline="Geheime Zeile", message="Geheimer Text", message_until=t + timedelta(days=1))
        self.device = Device.objects.create(
            owner=self.victim, endpoint="https://web.push.apple.com/geheim",
            keys={"auth": "geheim-auth", "p256dh": "geheim-key"}, zone="UTC", hour=9, mode="local")
        Notice.objects.create(device=self.device, person=self.person, year=t.year, kind="local",
                              status="failed", due_at=t)
        self.occasion = Occasion.objects.create(
            person=self.person, kind="custom", label="Geheimer Anlass", day=t.day, month=t.month)
        OccasionNotice.objects.create(device=self.device, occasion=self.occasion, year=t.year, kind="local",
                                      status="failed", due_at=t)
        HolidayNotice.objects.create(device=self.device, holiday="christmas", year=t.year, kind="holiday",
                                     status="failed", due_at=t)
        for card in (dict(person=self.person), dict(occasion=self.occasion)):
            Signer.objects.create(position=0, name="Geheime Anna", style="drawn", drawing="AAAA", **card)
        Relation.objects.create(person=self.person, kind="custom", label="Geheime Gruppe")
        early = EarlyReminder.objects.create(person=self.person, days=7)
        EarlyNotice.objects.create(device=self.device, early=early, year=t.year, kind="early", status="failed", due_at=t)
        lead = OccasionLead.objects.create(occasion=self.occasion, days=7)
        LeadNotice.objects.create(device=self.device, lead=lead, year=t.year, kind="early", status="failed", due_at=t)
        for entry in (dict(person=self.person), dict(occasion=self.occasion)):
            ReminderChoice.objects.create(hour=20, **entry)
        CardEvent.objects.create(person=self.person, year=t.year, kind="shared")
        HiddenHoliday.objects.create(owner=self.victim, kind="christmas")
        self.invite = Invite.objects.create(digest="0" * 64, created_by=self.victim, expires=t + timedelta(days=1))
        Release.objects.create(owner=self.victim, feature="invite")
        self.feedback = Feedback.objects.create(owner=self.victim, kind="idea", text="Geheime Idee", details="Geheim")
        self.stranger = User.objects.create_user("stranger")
        self.staff = User.objects.create_user("staff", is_staff=True)
        self.year = t.year

    def state(self):
        data = rows()
        data.pop(Session._meta.label)  # Signing in and out only touches the caller's own session.
        return data

    def browser(self, user=None):
        client = Client()
        if user:
            client.force_login(user)
            User.objects.filter(pk=user.pk).update(last_login=None)  # the only trace of signing in
        return client

    def attacks(self):
        """Every operation, aimed at the victim's person and device: (data, status)."""
        person = {"id": self.person.pk, "name": "X", "day": 1, "month": 1, "zone": "UTC", "theme": "onyx", "early": 3, "remind": "never",
                  "senders": [{"name": "X", "style": "caveat"}]}
        endpoint = {"endpoint": self.device.endpoint}
        forged = {"link": f"{self.person.pk}.{self.year}.{'0' * 64}"}
        return {
            "save": (person, 404), "delete": ({"id": self.person.pk}, 404), "revoke": ({"id": self.person.pk}, 404),
            "share-count": ({"id": self.person.pk, "theme": "onyx", "kind": "shared"}, 200),
            "device": ({**endpoint, "keys": {"auth": "a", "p256dh": "b"}, "zone": "UTC", "hour": 1, "mode": "local"}, 400),
            "sync": ({**endpoint, "zone": "Asia/Tokyo"}, 200), "disable": (endpoint, 200),
            "push-status": (endpoint, 200), "push-reschedule": (endpoint, 404), "push-test": (endpoint, 403),
            "login": ({"username": "victim", "password": "wrong-password"}, 401),
            "register": ({"invite": "A" * 43, "username": "victim", "password": PASSWORD}, 404),
            "card": (forged, 404), "card-interest": (forged, 404), "logout": ({}, 200),
        }

    def check(self, response, status, what):
        self.assertEqual(response.status_code, status, what)
        for secret in ("Geheim", "geheim", "victim"):
            self.assertNotContains(response, secret, status_code=status, msg_prefix=what)

    def test_every_route_is_listed(self):
        self.assertEqual({str(p.pattern) for p in views.urlpatterns}, ROUTES)
        self.assertEqual({str(p.pattern) for p in public_urls.urlpatterns},
                         {"api/csrf", "api/card", "api/card-interest"})

    def test_every_operation_is_listed(self):
        self.assertEqual(operations(), GUEST | OWN)
        self.assertEqual(set(self.attacks()), GUEST | OWN)

    def test_strangers_cannot_reach_another_account(self):
        before = self.state()
        for user in (self.stranger, self.staff):
            for op, (data, status) in self.attacks().items():
                response = post(self.browser(user), "/api/" + op, **data)
                self.check(response, status, f"{user.username} {op}")
                self.assertEqual(self.state(), before, op)
            browser = self.browser(user)
            self.assertFalse(post(browser, "/api/sync", **self.attacks()["sync"][0]).json()["pushActive"])
            self.assertFalse(post(browser, "/api/push-status", endpoint=self.device.endpoint).json()["active"])
            self.assertEqual(browser.get("/api/state", secure=True).json()["people"], [])
            self.check(browser.get("/api/account/export", secure=True), 200, "export")

    def occasion_attacks(self, own=None):
        """Occasions aimed at the victim, also mixed with an own person."""
        fields = dict(kind="wedding", day=1, month=1, early=3, remind="never", senders=[dict(name="X", style="caveat")])
        yield "delete", {"id": self.occasion.pk}
        yield "renew", {"id": self.occasion.pk}
        for person in filter(None, (self.person, own)):
            yield "save", {**fields, "person": person.pk, "id": self.occasion.pk}
        yield "save", {**fields, "person": self.person.pk}
        # The dates would tell the time zone of a stranger's person.
        yield "dates", {"kind": "wedding", "day": 1, "month": 1, "person": self.person.pk}
        yield "dates", {"kind": "wedding", "day": 1, "month": 1, "zone": "UTC", "id": self.occasion.pk}
        # Taking it over by giving it a recipient of its own.
        yield "save", {**fields, "zone": "UTC", "recipient": "X", "id": self.occasion.pk}

    def test_strangers_cannot_reach_occasions(self):
        own = Person.objects.create(owner=self.stranger, name="Ben", day=1, month=1, zone="UTC", theme="onyx")
        before = self.state()
        for user in (self.stranger, self.staff):
            for op, data in self.occasion_attacks(own):
                self.check(post(self.browser(user), "/api/occasions/" + op, **data), 404, op)
        for op, data in self.occasion_attacks():
            self.check(post(self.browser(), "/api/occasions/" + op, **data), 401, op)
        self.assertEqual(self.state(), before)

    def test_import_reaches_only_the_own_account(self):
        same = dict(name=self.person.name, day=self.person.day, month=self.person.month, zone="UTC")
        before = self.state()
        self.check(post(self.browser(), "/api/people/import", people=[same]), 401, "import")
        for extra in ({"id": self.person.pk}, {"owner": self.victim.pk}):
            self.check(post(self.browser(self.stranger), "/api/people/import", people=[{**same, **extra}]), 400, "import")
        self.assertEqual(self.state(), before)
        answer = post(self.browser(self.stranger), "/api/people/import", people=[same])
        self.assertEqual(answer.json(), {"created": 1, "known": 0})  # as if nobody knew this person
        self.assertEqual(Person.objects.filter(owner=self.victim).count(), 1)
        self.assertEqual(Person.objects.exclude(owner=self.victim).get().owner, self.stranger)

    def test_traditions_are_private(self):
        before = self.state()
        self.check(post(self.browser(), "/api/traditions", kind="christmas", on=True), 401, "guest")
        for on in (True, True):
            response = post(self.browser(self.stranger), "/api/traditions", kind="christmas", on=on)
            self.assertEqual(response.json()["hiddenHolidays"], [])
        self.assertEqual(self.state(), before)

    def test_feedback_and_invites_are_private(self):
        before = self.state()
        mark = {"id": self.feedback.pk}
        for user in (self.stranger, self.staff):
            browser = self.browser(user)
            self.assertEqual(browser.get("/api/feedback", secure=True).json(), {"feedback": []})
            self.assertEqual(browser.get("/api/invites", secure=True).json()["invites"], [])
            self.check(browser.get("/api/admin/feedback", secure=True), 403, "inbox")
            self.check(post(browser, "/api/feedback/delete", **mark), 404, "delete")
            self.check(post(browser, "/api/feedback/done", **mark, done=True), 403, "done")
            self.check(post(browser, "/api/invites/revoke", id=self.invite.pk), 404, "revoke")
            self.check(post(browser, "/api/invites/create"), 403, "create")
        for path in ("feedback", "invites", "admin/feedback"):
            self.check(self.browser().get("/api/" + path, secure=True), 401, path)
        for path in ("feedback/send", "feedback/delete", "feedback/done", "invites/create", "invites/revoke"):
            self.check(post(self.browser(), "/api/" + path, **mark), 401, path)
        self.assertEqual(self.state(), before)

    def test_guests_get_nothing(self):
        before = self.state()
        for op in OWN:
            self.check(post(self.browser(), "/api/" + op, **self.attacks()[op][0]), 401, op)
        for path in ("admin/users", "admin/statistics", "account/export"):
            self.check(self.browser().get("/api/" + path, secure=True), 401, path)
        for path in [f"admin/{op}" for op in ADMIN] + ["account/password", "account/delete"]:
            self.check(post(self.browser(), "/api/" + path, id=self.victim.pk), 401, path)
        self.assertEqual(self.state(), before)

    def test_ordinary_and_staff_accounts_cannot_manage_accounts(self):
        before = self.state()
        for user in (self.stranger, self.staff):
            browser = self.browser(user)
            for op in ADMIN:
                self.check(post(browser, "/api/admin/" + op, id=self.victim.pk, adminPassword=PASSWORD,
                                active=False, confirm="victim"), 403, op)
            for path in ("users", "statistics"):
                self.check(browser.get("/api/admin/" + path, secure=True), 403, path)
        self.assertEqual(self.state(), before)
