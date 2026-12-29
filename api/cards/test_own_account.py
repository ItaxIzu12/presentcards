"""Own account: change the password, download everything, delete everything."""
import json
from datetime import timedelta
from unittest.mock import patch

from django.apps import apps
from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.sessions.models import Session
from django.test import Client, TestCase
from django.utils.timezone import now

from .calendar import occurrence, token
from .models import Bucket, CardEvent, Device, EarlyNotice, EarlyReminder, Feedback, HolidayNotice, Invite, LeadNotice, Notice, Occasion, OccasionLead, OccasionNotice, Person, Relation, Release, ReminderChoice, ThemeTotal

ADMIN_PASSWORD = "Owner-Only-Long-Passphrase-37!"
PASSWORD = "Friend-Unique-Long-Passphrase-92!"
REPLACEMENT = "Replacement-Unique-Password-58!"


def post(client, path, **data):
    Bucket.objects.all().delete()
    return client.post(path, data, content_type="application/json", secure=True)


def rows():
    """Every row of every table, except request counters and anonymous totals."""
    return {
        model._meta.label: sorted(map(repr, model.objects.values_list()))
        for model in apps.get_models(include_auto_created=True)
        if model not in (Bucket, ThemeTotal)
    }


class OwnAccountTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser("owner", password=ADMIN_PASSWORD)
        self.friend = User.objects.create_user("friend", password=PASSWORD)
        self.browser = Client()
        self.assertTrue(self.browser.login(username="friend", password=PASSWORD))

    def fill(self, user, name="Mira"):
        """One birthday today with card texts, a device, a reminder and events."""
        today = now()
        person = Person.objects.create(
            owner=user, name=name, day=today.day, month=today.month, zone="UTC", theme="onyx",
            headline="Alles Gute", message="Bis bald, " + name, message_until=today + timedelta(days=1))
        device = Device.objects.create(
            owner=user, endpoint=f"https://web.push.apple.com/secret-{name}",
            keys={"auth": "secret-auth", "p256dh": "secret-key", "showName": True},
            zone="Europe/Berlin", hour=9, mode="smart")
        Notice.objects.create(device=device, person=person, year=today.year, kind="local",
                              status="delivered", delivered=today)
        occasion = Occasion.objects.create(person=person, kind="custom", label="Umzug von " + name,
                                           day=today.day, month=today.month)
        OccasionNotice.objects.create(device=device, occasion=occasion, year=today.year, kind="local",
                                      status="delivered", delivered=today)
        Relation.objects.create(person=person, kind="custom", label="Verein")
        early = EarlyReminder.objects.create(person=person, days=7)
        EarlyNotice.objects.create(device=device, early=early, year=today.year, kind="early",
                                   status="delivered", delivered=today)
        lead = OccasionLead.objects.create(occasion=occasion, days=3)
        LeadNotice.objects.create(device=device, lead=lead, year=today.year, kind="early",
                                  status="delivered", delivered=today)
        ReminderChoice.objects.create(person=person, hour=18)
        ReminderChoice.objects.create(occasion=occasion, muted=True)
        HolidayNotice.objects.create(device=device, holiday="christmas", year=today.year, kind="holiday",
                                     status="delivered", delivered=today)
        CardEvent.objects.create(person=person, year=today.year, kind="shared")
        Feedback.objects.create(owner=user, kind="idea", text="Idee von " + name, details="Fenster: 390 x 844")
        Release.objects.create(owner=user, feature="invite")
        Invite.objects.create(digest=("digest-" + name).ljust(64, "x"), created_by=user, expires=today + timedelta(days=14))
        return person, device

    # Password

    def test_password_change_keeps_this_browser_and_push_but_ends_other_sessions(self):
        person, device = self.fill(self.friend)
        other = Client()
        other.force_login(self.friend)
        stranger = Client()
        stranger.force_login(self.admin)
        old_key = self.browser.cookies[settings.SESSION_COOKIE_NAME].value
        result = post(self.browser, "/api/account/password", currentPassword=PASSWORD, password=REPLACEMENT)
        self.assertEqual(result.status_code, 200)
        self.friend.refresh_from_db()
        self.assertTrue(self.friend.check_password(REPLACEMENT))
        self.assertEqual(self.browser.get("/api/state", secure=True).json()["user"], "friend")
        self.assertEqual(other.get("/api/state", secure=True).json()["user"], "")
        self.assertEqual(stranger.get("/api/state", secure=True).json()["user"], "owner")
        self.assertFalse(Session.objects.filter(session_key=old_key).exists())
        self.assertTrue(Device.objects.filter(pk=device.pk, owner=self.friend).exists())
        link = token(person, occurrence(person, now())[0])
        self.assertEqual(post(Client(), "/api/card", link=link).status_code, 200)

    def test_password_change_is_validated(self):
        for data, status in (
            ({"currentPassword": "wrong", "password": REPLACEMENT}, 403),
            ({"currentPassword": PASSWORD, "password": "kurz"}, 400),
            ({"currentPassword": PASSWORD, "password": "x" * 257}, 400),
            ({"currentPassword": PASSWORD, "password": "123456789012345"}, 400),
            ({"currentPassword": PASSWORD, "password": PASSWORD}, 400),
            ({"currentPassword": PASSWORD, "password": 123456789012}, 400),
            ({"currentPassword": None, "password": REPLACEMENT}, 400),
            ({"currentPassword": "", "password": REPLACEMENT}, 400),
            ({"password": REPLACEMENT}, 400),
            ({"currentPassword": PASSWORD, "password": REPLACEMENT, "id": self.admin.pk}, 400),
        ):
            with self.subTest(data=data):
                self.assertEqual(post(self.browser, "/api/account/password", **data).status_code, status)
        self.friend.refresh_from_db()
        self.assertTrue(self.friend.check_password(PASSWORD))
        self.assertEqual(self.browser.get("/api/state", secure=True).json()["user"], "friend")

    def test_administrators_can_change_their_own_password(self):
        self.client.force_login(self.admin)
        self.assertEqual(post(self.client, "/api/account/password", currentPassword=ADMIN_PASSWORD,
                              password=REPLACEMENT).status_code, 200)

    # Export

    def test_export_holds_all_own_data_and_nothing_else(self):
        self.fill(self.friend)
        self.fill(self.admin, name="Fremde Person")
        response = self.browser.get("/api/account/export", secure=True)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        data = response.json()
        self.assertEqual(data["account"]["username"], "friend")
        person, = data["people"]
        self.assertEqual((person["name"], person["headline"], person["message"]),
                         ("Mira", "Alles Gute", "Bis bald, Mira"))
        self.assertEqual((person["relation"], person["relationLabel"]), ("custom", "Verein"))
        self.assertEqual(person["reminders"][0]["status"], "delivered")
        self.assertEqual(person["cardEvents"][0]["kind"], "shared")
        device, = data["devices"]
        self.assertEqual({k: device[k] for k in ("pushService", "hour", "mode", "showName")},
                         {"pushService": "web.push.apple.com", "hour": 9, "mode": "smart", "showName": True})
        self.assertNotIn("Fremde Person", response.content.decode())

    def test_export_covers_every_stored_field(self):
        """A new column must be exported or be named here as left out on purpose."""
        person, _ = self.fill(self.friend)
        data = self.browser.get("/api/account/export", secure=True).json()
        exported, = data["people"]
        device, = data["devices"]
        for model, keys, left_out in (
            (Person, exported, {"owner", "salt"}),
            (Device, device, {"owner", "endpoint", "keys"}),
            (Notice, exported["reminders"][0], {"id", "person", "lease_until"}),
            (EarlyReminder, exported["early"], {"id", "person"}),
            (EarlyNotice, exported["early"]["reminders"][0], {"id", "early", "lease_until"}),
            (OccasionLead, exported["occasions"][0]["early"], {"id", "occasion"}),
            (LeadNotice, exported["occasions"][0]["early"]["reminders"][0], {"id", "lead", "lease_until"}),
            (HolidayNotice, device["holidayReminders"][0], {"id", "device", "lease_until"}),
            (CardEvent, exported["cardEvents"][0], {"id", "person"}),
            (Feedback, data["feedback"][0], {"owner"}),
            (Release, data["releases"][0], {"id", "owner"}),
            (Invite, data["invites"][0], {"id", "digest", "created_by", "used_by"}),
        ):
            names = {"due_at": "dueAt", "retry_at": "retryAt", "delivered": "deliveredAt",
                     "received": "receivedAt", "rotation_start": "rotationStart",
                     "message_until": "messageUntil"}
            fields = {names.get(f.name, f.name) for f in model._meta.fields if f.name not in left_out}
            self.assertEqual(fields - set(keys), set(), model.__name__)
        self.assertEqual((exported["remind"], exported["occasions"][0]["remind"]), (18, "never"))

    def test_export_contains_no_secrets(self):
        person, device = self.fill(self.friend)
        text = self.browser.get("/api/account/export", secure=True).content.decode()
        self.friend.refresh_from_db()
        link = token(person, occurrence(person, now())[0])
        for secret in (self.friend.password, device.endpoint, "secret-auth", "secret-key",
                       str(person.salt), link, link.split(".")[-1]):
            self.assertNotIn(secret, text)

    # Deletion

    def test_deleting_leaves_no_row_in_any_table(self):
        self.fill(self.admin, name="Bleibt")
        ThemeTotal.objects.create(theme="onyx", shared=3)
        before = rows()
        admin = Client()
        admin.force_login(self.admin)
        code = post(admin, "/api/admin/invite", adminPassword=ADMIN_PASSWORD).json()["invite"]
        admin.logout()
        guest = Client()
        self.assertEqual(post(guest, "/api/register", invite=code, username="neu", password=PASSWORD).status_code, 200)
        user = User.objects.get(username="neu")
        person, _ = self.fill(user, name="Verschwindet")
        link = token(person, occurrence(person, now())[0])
        self.assertEqual(post(Client(), "/api/card", link=link).status_code, 200)
        second = Client()
        second.force_login(user)
        expired = Client()
        expired.force_login(user)
        Session.objects.filter(session_key=expired.cookies[settings.SESSION_COOKIE_NAME].value).update(
            expire_date=now() - timedelta(days=1))
        self.assertNotEqual(rows(), before)

        result = post(guest, "/api/account/delete", currentPassword=PASSWORD, confirm="neu")
        self.assertEqual(result.status_code, 200)
        after = rows()
        for table, content in after.items():
            if table == "auth.User":
                # The administrator's login time moved; compare accounts only.
                self.assertEqual(len(content), len(before[table]))
            else:
                self.assertEqual(content, before[table], table)
        self.assertEqual(ThemeTotal.objects.get().shared, 3)
        for client in (guest, second):
            self.assertEqual(client.get("/api/state", secure=True).json()["user"], "")
        self.assertEqual(post(Client(), "/api/card", link=link).status_code, 404)
        # The invite is gone for good, not free to be used again.
        self.assertEqual(post(Client(), "/api/register", invite=code, username="nochmal", password=PASSWORD).status_code, 404)

    def test_deleting_needs_password_and_exact_username(self):
        self.fill(self.friend)
        before = rows()
        for data, status in (
            ({"currentPassword": "wrong", "confirm": "friend"}, 403),
            ({"currentPassword": PASSWORD, "confirm": "Friend"}, 400),
            ({"currentPassword": PASSWORD, "confirm": ""}, 400),
            ({"currentPassword": PASSWORD, "confirm": True}, 400),
            ({"currentPassword": PASSWORD}, 400),
            ({"confirm": "friend"}, 400),
            ({"currentPassword": PASSWORD, "confirm": "friend", "id": self.admin.pk}, 400),
        ):
            with self.subTest(data=data):
                self.assertEqual(post(self.browser, "/api/account/delete", **data).status_code, status)
        self.assertEqual(rows(), before)

    def test_administrators_and_staff_cannot_delete_themselves(self):
        staff = User.objects.create_user("staff", password=PASSWORD, is_staff=True)
        for user, password in ((self.admin, ADMIN_PASSWORD), (staff, PASSWORD)):
            client = Client()
            client.force_login(user)
            self.assertEqual(post(client, "/api/account/delete", currentPassword=password,
                                  confirm=user.username).status_code, 403)
            self.assertTrue(User.objects.filter(pk=user.pk).exists())
            self.assertEqual(client.get("/api/state", secure=True).json()["user"], user.username)

    def test_administrator_deletion_also_removes_invite_and_expired_sessions(self):
        Invite.objects.create(digest="d" * 64, expires=now(), used_by=self.friend, used=now())
        Session.objects.update(expire_date=now() - timedelta(days=1))
        self.client.force_login(self.admin)
        self.assertEqual(post(self.client, "/api/admin/delete", id=self.friend.pk, confirm="friend",
                              adminPassword=ADMIN_PASSWORD).status_code, 200)
        self.assertFalse(Invite.objects.exists())
        self.assertEqual(Session.objects.count(), 1)

    # Access

    def test_guests_are_turned_away(self):
        guest = Client()
        self.assertEqual(guest.get("/api/account/export", secure=True).status_code, 401)
        for operation in ("password", "delete"):
            self.assertEqual(post(guest, "/api/account/" + operation).status_code, 401)

    def test_methods_types_and_unknown_operations(self):
        self.assertEqual(self.browser.post("/api/account/export", secure=True).status_code, 405)
        self.assertEqual(self.browser.get("/api/account/delete", secure=True).status_code, 405)
        self.assertEqual(post(self.browser, "/api/account/promote").status_code, 404)
        self.assertEqual(self.browser.post("/api/account/delete", {"confirm": "friend"}, secure=True).status_code, 415)
        for body in ("[]", "{", "null"):
            self.assertEqual(self.browser.post("/api/account/delete", body, content_type="application/json",
                                               secure=True).status_code, 400)

    def test_csrf_is_required(self):
        browser = Client(enforce_csrf_checks=True)
        browser.force_login(self.friend)
        for operation in ("password", "delete"):
            self.assertEqual(post(browser, "/api/account/" + operation, currentPassword=PASSWORD,
                                  confirm="friend").status_code, 403)
        self.assertTrue(User.objects.filter(pk=self.friend.pk).exists())

    def test_password_guesses_are_limited(self):
        Bucket.objects.all().delete()
        body = json.dumps({"currentPassword": "wrong", "confirm": "friend"})
        with patch("cards.limit.time.time", return_value=1800000010):
            codes = [self.browser.post("/api/account/delete", body, content_type="application/json",
                                       secure=True).status_code for _ in range(6)]
        self.assertEqual(codes, [403] * 5 + [429])

    def test_log_names_nobody(self):
        with self.assertLogs(level="WARNING") as log:
            post(self.browser, "/api/account/delete", currentPassword=PASSWORD, confirm="friend")
        self.assertNotIn("friend", "".join(log.output))
