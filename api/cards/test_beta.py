"""Private beta: feedback, invitations from released accounts, releases, sums."""
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth.models import User
from django.db import connection
from django.test import Client, TestCase
from django.utils.timezone import now

from . import features, feedback
from .models import Bucket, CardEvent, Device, Feedback, Invite, Person, Release, StatisticsOwner
from .test_own_account import post

ADMIN_PASSWORD = "Owner-Only-Long-Passphrase-37!"
PASSWORD = "Friend-Unique-Long-Passphrase-92!"


class Beta(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser("owner", password=ADMIN_PASSWORD)
        self.friend = User.objects.create_user("friend", password=PASSWORD)
        self.office, self.browser = Client(), Client()
        self.office.force_login(self.admin)
        self.browser.force_login(self.friend)

    def manage(self, operation, **data):
        Bucket.objects.all().delete()
        return post(self.office, "/api/admin/" + operation, **{"adminPassword": ADMIN_PASSWORD, **data})

    def call(self, path, browser=None, **data):
        Bucket.objects.all().delete()
        return post(browser or self.browser, "/api/" + path, **data)

    def read(self, path, browser=None):
        return (browser or self.browser).get("/api/" + path, secure=True).json()


class FeedbackTests(Beta):
    def test_sent_read_dealt_with_and_deleted(self):
        answer = self.call("feedback/send", kind="problem", text="  Der Knopf fehlt.\nSeit gestern.  ", details="Bereich: Kalender")
        self.assertEqual(answer.status_code, 200)
        mine, = answer.json()["feedback"]
        self.assertEqual((mine["text"], mine["details"], mine["done"]),
                         ("Der Knopf fehlt.\nSeit gestern.", "Bereich: Kalender", None))
        self.call("feedback/send", kind="idea", text="Zweite")
        got = self.read("admin/feedback", self.office)["feedback"]
        self.assertEqual([(f["user"], f["text"][:3]) for f in got], [("friend", "Zwe"), ("friend", "Der")])
        done = self.call("feedback/done", self.office, id=got[0]["id"], done=True).json()["feedback"]
        self.assertEqual([f["text"][:3] for f in done], ["Der", "Zwe"])  # open ones first
        self.assertTrue(self.read("feedback")["feedback"][0]["done"])  # the sender sees it, too
        self.assertIsNone(self.call("feedback/done", self.office, id=got[0]["id"], done=False).json()["feedback"][0]["done"])
        self.assertEqual(len(self.call("feedback/delete", id=mine["id"]).json()["feedback"]), 1)
        self.assertEqual(self.call("feedback/delete", id=mine["id"]).status_code, 404)

    def test_wrong_input_is_refused(self):
        for data in (dict(kind="idea"), dict(kind="idea", text="   "), dict(kind="praise", text="x"), dict(kind=[], text="x"),
                     dict(kind="idea", text="x" * 2001), dict(kind="idea", text=5), dict(kind="idea", text="x\0"),
                     dict(kind="idea", text="x", details="x" * 501), dict(kind="idea", text="x", details=None),
                     dict(kind="idea", text="x", owner=self.admin.pk)):
            self.assertEqual(self.call("feedback/send", **data).status_code, 400, data)
        for data in (dict(), dict(id="1"), dict(id=True), dict(id=1, more=1)):
            self.assertEqual(self.call("feedback/delete", **data).status_code, 400, data)
        self.assertEqual(self.call("feedback/done", self.office, id=1, done="ja").status_code, 400)
        self.assertEqual(self.call("feedback/done", self.office, id=1, done=True).status_code, 404)
        self.assertEqual(self.call("feedback/other").status_code, 404)
        self.assertEqual(self.browser.get("/api/feedback/send", secure=True).status_code, 405)
        self.assertFalse(Feedback.objects.exists())

    def test_limits(self):
        Feedback.objects.bulk_create(Feedback(owner=self.friend, kind="idea", text=str(i)) for i in range(feedback.MOST))
        self.assertEqual(self.call("feedback/send", kind="idea", text="zu viel").status_code, 409)
        Feedback.objects.all().delete()
        Bucket.objects.all().delete()
        with patch("cards.limit.time.time", return_value=1800000010):
            codes = [self.browser.post("/api/feedback/send", dict(kind="idea", text="x"), content_type="application/json",
                                       secure=True).status_code for _ in range(6)]
        self.assertEqual(codes, [200] * 5 + [429])

    def test_only_old_and_done_messages_are_tidied_away(self):
        t = now()
        for text, done in (("offen", None), ("frisch", t - timedelta(days=364)), ("alt", t - timedelta(days=366))):
            Feedback.objects.create(owner=self.friend, kind="idea", text=text, done=done)
        feedback.tidy(t)
        self.assertEqual(set(Feedback.objects.values_list("text", flat=True)), {"offen", "frisch"})


class InviteTests(Beta):
    def release(self, on=True):
        return self.manage("feature", id=self.friend.pk, feature="invite", on=on)

    def register(self, code, name):
        return self.call("register", Client(), invite=code, username=name, password=PASSWORD)

    def test_closed_until_released(self):
        self.assertEqual(self.read("state")["features"], [])
        self.assertEqual(self.call("invites/create").status_code, 403)
        answer = self.release()
        self.assertEqual(answer.status_code, 200)
        self.assertEqual({u["username"]: u["features"] for u in answer.json()["users"]}, {"friend": ["invite"], "owner": []})
        self.assertEqual(self.read("state")["features"], ["invite"])
        self.assertEqual(self.call("invites/create").status_code, 200)
        self.release(on=False)
        self.assertEqual(self.read("state")["features"], [])
        self.assertEqual(self.call("invites/create").status_code, 403)

    def test_release_is_checked(self):
        for data in (dict(feature="invite"), dict(feature="premium", on=True), dict(feature="invite", on=1), dict(on=True),
                     dict(feature="invite", on=True, price=5)):
            self.assertEqual(self.manage("feature", id=self.friend.pk, **data).status_code, 400, data)
        self.assertEqual(self.manage("feature", id=self.friend.pk, feature="invite", on=True, adminPassword="wrong").status_code, 403)
        self.assertEqual(self.manage("feature", id=self.admin.pk, feature="invite", on=True).status_code, 403)
        # The extra field belongs to this operation only.
        self.assertEqual(self.manage("status", id=self.friend.pk, active=True, on=True).status_code, 400)
        self.assertFalse(Release.objects.exists())
        with self.assertRaises(KeyError):
            features.allowed(self.friend, "premium")

    def test_three_invites_and_one_back_after_revoking(self):
        self.release()
        codes = [self.call("invites/create").json()["invite"] for _ in range(3)]
        self.assertEqual(self.register(codes[0], "eins").status_code, 200)
        self.assertEqual(self.call("invites/create").status_code, 409)
        mine = self.read("invites")
        self.assertEqual((mine["left"], [i["used"] for i in mine["invites"]]), (0, [True, False, False]))
        self.assertNotIn("eins", str(mine))  # who came is not told
        for code in codes:
            self.assertNotIn(code, str(mine))
        self.assertEqual(self.call("invites/revoke", id=mine["invites"][0]["id"]).status_code, 404)
        self.assertEqual(self.call("invites/revoke", id=mine["invites"][1]["id"]).json()["left"], 1)
        self.assertEqual(self.register(codes[1], "zwei").status_code, 404)
        self.assertEqual(self.register(codes[2], "drei").status_code, 200)
        # An expired link gives the place back.
        self.call("invites/create")
        self.assertEqual(self.read("invites")["left"], 0)
        Invite.objects.filter(used=None).update(expires=now() - timedelta(seconds=1))
        self.assertEqual(self.read("invites")["left"], 1)

    def test_a_blocked_or_deleted_account_lets_nobody_in(self):
        self.release()
        first, second = (self.call("invites/create").json()["invite"] for _ in range(2))
        self.manage("status", id=self.friend.pk, active=False)
        self.assertEqual(self.register(first, "eins").status_code, 404)
        self.assertEqual(self.manage("status", id=self.friend.pk, active=True).json()["invites"][0]["by"], "friend")
        self.assertEqual(self.register(first, "eins").status_code, 200)
        self.manage("delete", id=self.friend.pk, confirm="friend")
        self.assertEqual(self.register(second, "zwei").status_code, 404)
        self.assertTrue(User.objects.filter(username="eins").exists())

    def test_administrators_see_and_revoke_open_invites(self):
        code = self.manage("invite").json()["invite"]
        listed, = self.read("admin/users", self.office)["invites"]
        self.assertEqual(listed["by"], "owner")
        self.assertNotIn(code, str(listed))
        self.assertEqual(self.manage("invite-revoke", id=listed["id"], adminPassword="wrong").status_code, 403)
        self.assertEqual(self.manage("invite-revoke", id=listed["id"]).json()["invites"], [])
        self.assertEqual(self.manage("invite-revoke", id=listed["id"]).status_code, 404)
        self.assertEqual(self.manage("invite-revoke", id="1").status_code, 400)
        self.assertEqual(self.register(code, "neu").status_code, 404)

    def test_invite_input_is_checked(self):
        self.release()
        for path, data in (("create", dict(days=99)), ("revoke", dict()), ("revoke", dict(id="1")), ("revoke", dict(id=True))):
            self.assertEqual(self.call("invites/" + path, **data).status_code, 400, data)
        self.assertEqual(self.call("invites/other").status_code, 404)


class JourneyTests(Beta):
    def test_sums_only(self):
        t = now()
        StatisticsOwner.objects.create(pk=1, owner=self.admin)
        second = User.objects.create_user("second")
        User.objects.create_user("blocked", is_active=False)
        Person.objects.create(owner=self.admin, name="Zählt nicht", day=1, month=1, zone="UTC", theme="onyx")
        for user, years in ((self.friend, (2025, 2026)), (second, (2026,))):
            person = Person.objects.create(owner=user, name="Geheim", day=1, month=1, zone="UTC", theme="onyx")
            for year in years:
                CardEvent.objects.create(person=person, year=year, kind="shared")
            CardEvent.objects.create(person=person, year=2026, kind="opened")
        Device.objects.create(owner=second, endpoint="https://web.push.apple.com/x", keys={}, zone="UTC", hour=9, mode="local")
        Device.objects.create(owner=second, endpoint="https://web.push.apple.com/y", keys={}, zone="UTC", hour=9, mode="local")
        User.objects.create_user("new", date_joined=t)
        self.assertEqual(self.read("admin/statistics", self.office)["journey"],
                         dict(accounts=3, started=2, reminded=1, shared=2, again=1))


class RollbackTests(Beta):
    def test_the_previous_release_can_delete_an_account(self):
        """It knows neither table, so the database has to clean up."""
        Feedback.objects.create(owner=self.friend, kind="idea", text="x")
        Release.objects.create(owner=self.friend, feature="invite")
        with connection.cursor() as c:
            c.execute("DELETE FROM django_session")
            c.execute("DELETE FROM auth_user WHERE id = %s", [self.friend.pk])
        self.assertFalse(Feedback.objects.exists() or Release.objects.exists())
