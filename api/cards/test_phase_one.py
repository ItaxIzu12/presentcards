"""Phase one: counting reminders and cards, card interest, invite sign-up."""
from datetime import datetime, timedelta, timezone
from importlib import import_module
from unittest.mock import patch

from django.apps import apps
from django.contrib.auth.models import User
from django.test import Client, TestCase, override_settings

from worker import tick
from .calendar import token
from .models import Bucket, CardEvent, Device, Invite, Notice, Person

ADMIN_PASSWORD = "Owner-Only-Long-Passphrase-37!"
NEW_PASSWORD = "Fresh-Unique-Long-Passphrase-58!"
BIRTHDAY = datetime(2027, 3, 15, 12, tzinfo=timezone.utc)


def post(client, path, **data):
    return client.post(path, data, content_type="application/json", secure=True)


class CountingTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_superuser("owner", password=ADMIN_PASSWORD)
        import_module("cards.migrations.0006_statistics").assign_owner(apps, None)
        self.friend = User.objects.create_user("friend")
        self.person = Person.objects.create(owner=self.friend, name="Lena", day=15, month=3,
                                            zone="Europe/Berlin", theme="jade")
        self.link = token(self.person, 2027)

    def phase(self):
        self.client.force_login(self.owner)
        return self.client.get("/api/admin/statistics", secure=True).json()["phase"]

    @patch.dict("os.environ", VAPID_PRIVATE="fake", CONTACT="test@example.com")
    @patch("worker.webpush")
    def test_delivered_reminders_count_once_per_card(self, push):
        for n in range(2):
            Device.objects.create(owner=self.friend, endpoint=f"https://fcm.googleapis.com/{n}",
                                  keys={}, zone="Europe/Berlin", hour=8, mode="local")
        with patch("worker.now", return_value=BIRTHDAY):
            tick()
        self.assertEqual(push.call_count, 2)
        self.assertEqual(Notice.objects.exclude(delivered=None).count(), 2)
        with patch("cards.statistics.now", return_value=BIRTHDAY):
            self.assertEqual(self.phase()["reminders"], 1)

    @patch.dict("os.environ", VAPID_PRIVATE="fake", CONTACT="test@example.com")
    @patch("worker.webpush", side_effect=Exception("offline"))
    def test_failed_reminder_is_not_counted(self, push):
        Device.objects.create(owner=self.friend, endpoint="https://fcm.googleapis.com/x",
                              keys={}, zone="Europe/Berlin", hour=8, mode="local")
        with patch("worker.now", return_value=BIRTHDAY):
            tick()
        self.assertFalse(Notice.objects.exclude(delivered=None).exists())

    def test_shared_opened_and_interest_once_per_card(self):
        self.client.force_login(self.friend)
        with patch("cards.statistics.now", return_value=BIRTHDAY):
            for kind in ("shared", "copied"):
                self.assertEqual(post(self.client, "/api/share-count", theme="jade", kind=kind,
                                      id=self.person.pk).json(), {"ok": True})
        self.assertEqual(post(self.client, "/api/share-count", theme="jade", kind="shared",
                              id="1").status_code, 400)
        guest = Client()
        with patch("cards.views.now", return_value=BIRTHDAY):
            for _ in range(3):
                self.assertEqual(post(guest, "/api/card", link=self.link).status_code, 200)
            self.assertEqual(post(guest, "/api/card-interest", link=self.link).json(), {"ok": True})
            self.assertEqual(post(guest, "/api/card-interest", link="1.2027." + "0" * 64).status_code, 404)
        self.assertEqual(sorted(CardEvent.objects.values_list("kind", flat=True)),
                         ["interest", "opened", "shared"])
        with patch("cards.statistics.now", return_value=BIRTHDAY + timedelta(days=1)):
            phase = self.phase()
        self.assertEqual((phase["cardsShared"], phase["cardsOpened"], phase["interest"]), (1, 1, 1))
        with patch("cards.statistics.now", return_value=datetime.now(timezone.utc) + timedelta(days=91)):
            self.assertEqual(self.phase()["cardsOpened"], 0)

    def test_foreign_card_id_is_not_marked(self):
        other = User.objects.create_user("other")
        self.client.force_login(other)
        self.assertEqual(post(self.client, "/api/share-count", theme="jade", kind="shared",
                              id=self.person.pk).json(), {"ok": True})
        self.assertFalse(CardEvent.objects.exists())

    def test_closed_card_cannot_be_marked(self):
        with patch("cards.views.now", return_value=BIRTHDAY + timedelta(days=3)):
            self.assertEqual(post(Client(), "/api/card-interest", link=self.link).status_code, 404)
        self.assertFalse(CardEvent.objects.exists())


@override_settings(
    ROOT_URLCONF="cards.public_urls",
    MIDDLEWARE=["django.middleware.security.SecurityMiddleware", "cards.limit.Limit",
                "django.middleware.csrf.CsrfViewMiddleware"],
    CSRF_COOKIE_NAME="presentcards_public_csrf",
    RATE_LIMIT_NAMESPACE="public-cards:",
)
class PublicInterestTests(TestCase):
    def test_interest_is_public_but_register_is_not(self):
        friend = User.objects.create_user("friend")
        person = Person.objects.create(owner=friend, name="Lena", day=15, month=3,
                                       zone="Europe/Berlin", theme="jade")
        with patch("cards.views.now", return_value=BIRTHDAY):
            self.assertEqual(post(self.client, "/api/card-interest", link=token(person, 2027)).status_code, 200)
        self.assertEqual(post(self.client, "/api/register", invite="x").status_code, 404)


class InviteTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser("owner", password=ADMIN_PASSWORD)
        self.client.force_login(self.admin)

    def invite(self):
        result = post(self.client, "/api/admin/invite", adminPassword=ADMIN_PASSWORD)
        self.assertEqual(result.status_code, 200)
        return result.json()["invite"]

    def register(self, code, username="neu", password=NEW_PASSWORD):
        Bucket.objects.all().delete()
        return post(Client(), "/api/register", invite=code, username=username, password=password)

    def test_admin_only_and_password_checked(self):
        self.assertEqual(post(self.client, "/api/admin/invite", adminPassword="wrong").status_code, 403)
        self.client.force_login(User.objects.create_user("friend"))
        self.assertEqual(post(self.client, "/api/admin/invite", adminPassword=ADMIN_PASSWORD).status_code, 403)
        self.assertFalse(Invite.objects.exists())

    def test_only_the_digest_is_stored(self):
        code = self.invite()
        self.assertEqual(len(code), 43)
        self.assertNotIn(code, Invite.objects.get().digest)

    def test_single_use_sign_up_creates_an_ordinary_signed_in_account(self):
        code = self.invite()
        result = self.register(code)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["user"], "neu")
        user = User.objects.get(username="neu")
        self.assertFalse(user.is_staff or user.is_superuser)
        self.assertTrue(user.check_password(NEW_PASSWORD))
        self.assertEqual(Invite.objects.get().used_by, user)
        self.assertEqual(self.register(code, username="zweiter").status_code, 404)
        self.assertFalse(User.objects.filter(username="zweiter").exists())

    def test_rejected_sign_ups_keep_the_invite(self):
        code = self.invite()
        self.assertEqual(self.register(code, username="owner").status_code, 400)
        self.assertEqual(self.register(code, password="kurz").status_code, 400)
        self.assertEqual(self.register(code, password="123456789012").status_code, 400)
        self.assertEqual(self.register("A" * 43).status_code, 404)
        self.assertEqual(self.register("../../etc").status_code, 404)
        self.assertIsNone(Invite.objects.get().used)
        self.assertEqual(self.register(code).status_code, 200)

    def test_expired_invite_is_refused(self):
        code = self.invite()
        Invite.objects.update(expires=datetime.now(timezone.utc) - timedelta(seconds=1))
        self.assertEqual(self.register(code).status_code, 404)

    def test_sign_up_is_rate_limited_and_needs_csrf(self):
        code = self.invite()
        guarded = Client(enforce_csrf_checks=True)
        self.assertEqual(post(guarded, "/api/register", invite=code, username="neu",
                              password=NEW_PASSWORD).status_code, 403)
        Bucket.objects.all().delete()
        guest = Client()
        with patch("cards.limit.time.time", return_value=1800000010):
            for _ in range(5):
                post(guest, "/api/register", invite="A" * 43, username="x", password=NEW_PASSWORD)
            self.assertEqual(post(guest, "/api/register", invite=code, username="neu",
                                  password=NEW_PASSWORD).status_code, 429)

    def test_unknown_fields_are_refused(self):
        code = self.invite()
        Bucket.objects.all().delete()
        self.assertEqual(post(Client(), "/api/register", invite=code, username="neu",
                              password=NEW_PASSWORD, is_superuser=True).status_code, 400)
        self.assertFalse(User.objects.filter(username="neu").exists())
