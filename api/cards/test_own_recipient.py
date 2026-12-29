"""Occasions for a recipient of their own: no person, own name and time zone."""
import json
from unittest.mock import patch

from django.contrib.auth.models import User
from django.db import IntegrityError, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from django.test import Client, TransactionTestCase

from . import accounts, calendar, occasions
from .models import Bucket, Device, HolidayNotice, Notice, Occasion, OccasionNotice, Person
from .test_occasions import Base
from .test_own_account import post
from .test_reliability import ENV, berlin


@patch.dict("os.environ", ENV)
class OwnRecipientTests(Base):
    def setUp(self):
        super().setUp()
        self.occasion.delete()

    def save(self, t, **data):
        Bucket.objects.all().delete()
        with patch("cards.occasions.now", return_value=t), patch("cards.views.now", return_value=t):
            return post(self.client, "/api/occasions/save", **data)

    def own(self, t, **data):
        """Save for a recipient of its own and return it as the owner sees it."""
        response = self.save(t, **{"kind": "christmas", "zone": "Europe/Berlin", "recipient": "Familie Müller", **data})
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()["occasions"][-1]

    def open(self, t, link):
        Bucket.objects.all().delete()
        with patch("cards.views.now", return_value=t), patch("cards.occasions.now", return_value=t):
            return post(Client(), "/api/card", link=link)

    def test_the_card_remembers_whom_it_addresses(self):
        t = berlin(2026, 12, 25, 9)
        for name in ("plural", "formal", "we"):
            o = self.own(t, kind="christmas", recipient="Familie " + name, **{name: True})
            shown = self.open(t, o["link"]).json()
            self.assertEqual([n for n in ("plural", "formal", "we") if o[n] and shown[n]], [name])
            # Older versions of the app do not send it; what is saved stays.
            same = self.own(t, id=o["id"], kind="christmas", recipient="Familie " + name, message="Hallo")
            self.assertEqual((same[name], same["link"]), (True, o["link"]))
            self.assertFalse(self.own(t, id=o["id"], kind="christmas", recipient="Familie " + name, **{name: False})[name])
            for wrong in (1, "true", None):
                self.assertEqual(self.save(t, kind="christmas", zone="UTC", recipient="Team", **{name: wrong}).status_code, 400)

    def test_card_without_any_birthday_contact(self):
        Person.objects.all().delete()
        o = self.own(berlin(2026, 12, 1), recipient="  Lena  &  Tom ", zone="Asia/Tokyo", headline="Frohes Fest")
        self.assertEqual((o["recipient"], o["zone"], o["start"]), ("Lena & Tom", "Asia/Tokyo", "2026-12-25T00:00:00+09:00"))
        for t, status in ((berlin(2026, 12, 24, 15, 59), 404), (berlin(2026, 12, 24, 16), 200),
                          (berlin(2026, 12, 26, 16), 200), (berlin(2026, 12, 26, 16, 1), 404)):
            self.assertEqual(self.open(t, o["link"]).status_code, status, t)
        card = self.open(berlin(2026, 12, 25), o["link"]).json()
        self.assertEqual((card["name"], card["headline"]), ("Lena & Tom", "Frohes Fest"))
        self.assertEqual(set(card), {"kind", "theme", "language", "plural", "formal", "we", "headline", "message", "closing",
                                     "signature", "senders", "name", "expires"})
        self.assertFalse(Person.objects.exists())

    def test_either_a_person_or_a_time_zone(self):
        t = berlin(2026, 12, 1)
        fields = dict(kind="christmas", recipient="Team")
        for wrong in (dict(), dict(person=self.person.pk, zone="UTC"), dict(zone=""), dict(zone="Europe"), dict(zone=None),
                      dict(zone="../etc/passwd"), dict(zone="Mond/Krater"), dict(zone=1), dict(zone="x" * 65),
                      dict(zone="UTC", recipient=""), dict(zone="UTC", recipient=" \n"), dict(zone="UTC", account=1),
                      dict(zone="UTC", recipient="x" * 81), dict(person=None)):
            self.assertEqual(self.save(t, **{**fields, **wrong}).status_code, 400, wrong)
        self.assertEqual(self.save(t, kind="christmas", zone="UTC").status_code, 400)
        self.assertFalse(Occasion.objects.exists())

    def test_database_refuses_contradictions(self):
        both = dict(kind="christmas", day=24, month=12)
        for wrong in (dict(), dict(person=self.person, account=self.user), dict(person=self.person, own_zone="UTC"),
                      dict(account=self.user, recipient="Team"), dict(account=self.user, own_zone="UTC")):
            with self.assertRaises(IntegrityError, msg=wrong), transaction.atomic():
                Occasion.objects.create(**both, **wrong)

    def test_reminded_once_in_its_own_time_zone(self):
        o = self.own(berlin(2027, 6, 1), kind="nameday", day=12, month=6, zone="Asia/Tokyo", recipient="Team")
        self.device.mode = "recipient"
        self.device.save()
        # 7 in the morning in Tokyo is midnight in Berlin (summer time).
        self.assertFalse(self.run_at(berlin(2027, 6, 11, 23, 59)).called)
        push = self.run_at(berlin(2027, 6, 12))
        sent, = self.sent(push)
        self.assertEqual((sent["id"], sent["o"], sent["k"]), ("0", str(o["id"]), "recipient"))
        self.assertNotIn("Team", json.dumps(sent))
        self.assertFalse(self.run_at(berlin(2027, 6, 12, 8)).called)
        row, = self.api("push-status", berlin(2027, 6, 12, 8)).json()["today"]
        self.assertEqual((row["person"], row["occasion"], row["status"]), (None, o["id"], "delivered"))
        self.device.keys["showName"] = True
        self.device.save()
        self.assertEqual(self.api("push-reschedule", berlin(2027, 6, 12, 8)).json()["planned"], 1)
        self.assertEqual(self.sent(self.run_at(berlin(2027, 6, 12, 8, 1)))[0]["name"], "Team")

    def test_new_year_text_removal_and_outage(self):
        o = self.own(berlin(2026, 12, 1), kind="silvester", message="Guten Rutsch")
        self.assertEqual(self.open(berlin(2027, 1, 1, 0, 59, 59), o["link"]).status_code, 200)
        self.run_at(berlin(2027, 1, 1, 0, 30))
        self.assertEqual(Occasion.objects.get().message, "Guten Rutsch")
        self.assertEqual(HolidayNotice.objects.get().status, "delivered")
        self.run_at(berlin(2027, 1, 1, 1))
        self.assertEqual((Occasion.objects.get().message, Occasion.objects.get().recipient), ("", "Familie Müller"))
        self.assertEqual(self.open(berlin(2027, 1, 1, 1), o["link"]).status_code, 404)
        HolidayNotice.objects.all().delete()
        self.run_at(berlin(2027, 12, 30))
        self.run_at(berlin(2028, 1, 2))
        missed = self.api("push-status", berlin(2028, 1, 2, 8)).json()["missed"]
        self.assertEqual(missed, [dict(person=None, occasion=o["id"], holiday="silvester", cards=1,
                                       date="2027-12-31")])

    def test_time_zone_change_never_repeats(self):
        o = self.own(berlin(2027, 6, 1), kind="nameday", day=12, month=6)
        change = dict(id=o["id"], kind="nameday", day=12, month=6)
        self.run_at(berlin(2027, 6, 12, 7))
        again = self.own(berlin(2027, 6, 12, 8), **change, zone="Europe/London")
        self.assertEqual(OccasionNotice.objects.get().status, "delivered")
        self.assertEqual(again["link"], o["link"])
        OccasionNotice.objects.update(status="failed", delivered=None)
        self.own(berlin(2027, 6, 12, 8), **change, zone="Europe/Paris")
        self.assertFalse(OccasionNotice.objects.exists())

    def test_switching_between_the_two(self):
        t = berlin(2026, 12, 1)
        response = self.save(t, kind="christmas", person=self.person.pk, recipient="Lena & Tom", message="Hallo")
        o = response.json()["people"][0]["occasions"][0]
        zone = self.person.zone
        # Same name and zone: the shared link lives on.
        own = self.own(t, id=o["id"], recipient="Lena & Tom", zone=zone)
        self.assertEqual((own["link"], own["message"]), (o["link"], "Hallo"))
        row = Occasion.objects.get()
        self.assertEqual((row.person, row.account, row.own_zone), (None, self.user, zone))
        back = self.save(t, id=o["id"], kind="christmas", person=self.person.pk, recipient="Lena").json()
        self.assertEqual(back["occasions"], [])
        entry, = back["people"][0]["occasions"]
        self.assertEqual(entry["recipient"], "")
        self.assertNotEqual(entry["link"], o["link"])  # another name
        self.assertNotIn("zone", entry)
        row.refresh_from_db()
        self.assertEqual((row.person, row.account, row.own_zone), (self.person, None, ""))
        # A recipient of its own does not go with the person.
        self.own(t, id=o["id"])
        self.person.delete()
        self.assertEqual(Occasion.objects.count(), 1)

    def test_limit_per_account(self):
        t = berlin(2026, 12, 1)
        with patch.object(occasions, "OWN_LIMIT", 2):
            first = self.own(t)
            self.own(t, recipient="Oma")
            refused = self.save(t, kind="christmas", zone="UTC", recipient="Team")
            self.assertEqual((refused.status_code, "2 Anlässe" in refused.json()["error"]), (409, True))
            self.own(t, id=first["id"], recipient="Team")
            person = self.save(t, kind="christmas", person=self.person.pk).json()["people"][0]["occasions"][0]
            self.assertEqual(self.save(t, id=person["id"], kind="christmas", zone="UTC", recipient="Team").status_code, 409)

    def test_strangers_reach_nothing(self):
        o = self.own(berlin(2026, 12, 1))
        before = Occasion.objects.values().get()
        stranger = User.objects.create_user("stranger")
        person = Person.objects.create(owner=stranger, name="Ben", day=1, month=1, zone="UTC", theme="onyx")
        browser = Client()
        browser.force_login(stranger)
        fields = dict(id=o["id"], kind="christmas")
        for op, data in (("delete", dict(id=o["id"])), ("renew", dict(id=o["id"])),
                         ("save", dict(fields, zone="UTC", recipient="X")), ("save", dict(fields, person=person.pk))):
            response = post(browser, "/api/occasions/" + op, **data)
            self.assertEqual((response.status_code, "Müller" in response.content.decode()), (404, False), op)
        for path in ("/api/state", "/api/account/export"):
            self.assertEqual(browser.get(path, secure=True).json()["occasions"], [], path)
        self.assertEqual(self.client.get("/api/account/export", secure=True).json()["occasions"][0]["zone"], "Europe/Berlin")
        self.assertEqual(Occasion.objects.values().get(), before)
        self.user.is_active = False
        self.user.save()
        self.assertEqual(self.open(berlin(2026, 12, 24), o["link"]).status_code, 404)

    def test_renew_delete_and_state_tag(self):
        o = self.own(berlin(2026, 12, 1))

        def read(tag=""):
            return self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag)
        tag = read()["ETag"]
        self.assertEqual(read(tag).status_code, 304)
        renewed = post(self.client, "/api/occasions/renew", id=o["id"]).json()["occasions"][0]
        self.assertNotEqual(renewed["link"], o["link"])
        fresh = read(tag)
        self.assertEqual((fresh.status_code, len(fresh.json()["occasions"])), (200, 1))
        self.assertEqual(post(self.client, "/api/occasions/delete", id=o["id"]).json()["occasions"], [])
        self.assertEqual(read(fresh["ETag"]).status_code, 200)


class RecipientMigrationTests(TransactionTestCase):
    def migrate(self, name):
        MigrationExecutor(connection).migrate([("cards", name)])
        return MigrationExecutor(connection).loader.project_state([("cards", name)]).apps

    def tearDown(self):
        self.latest()

    def latest(self):
        executor = MigrationExecutor(connection)
        executor.migrate(executor.loader.graph.leaf_nodes())

    def test_existing_occasions_keep_person_card_and_link(self):
        old = self.migrate("0016_signer_cascade")
        user = old.get_model("auth", "User").objects.create(username="owner")
        person = old.get_model("cards", "Person").objects.create(
            owner=user, name="Lena", day=15, month=3, zone="Asia/Tokyo", theme="jade")
        model = old.get_model("cards", "Occasion")
        for recipient in ("", "Lena & Tom"):
            model.objects.create(person=person, kind="christmas", day=24, month=12, recipient=recipient, message="Hallo")
        before = list(model.objects.order_by("pk").values())
        links = [calendar.occasion_token(o, 2026) for o in model.objects.order_by("pk")]

        current = self.migrate("0020_occasion_voice").get_model("cards", "Occasion")
        after = list(current.objects.order_by("pk").values())
        self.assertEqual([{k: v for k, v in row.items() if k not in ("account_id", "own_zone", "plural", "formal", "we")} for row in after], before)
        self.assertEqual({(row["account_id"], row["own_zone"], row["plural"], row["formal"], row["we"]) for row in after},
                         {(None, "", False, False, False)})
        self.latest()  # the code of today needs the tables of today
        kept = list(Occasion.objects.order_by("pk"))
        self.assertEqual([calendar.occasion_token(o, 2026) for o in kept], links)
        self.assertEqual([(o.zone, o.owner_id) for o in kept], [("Asia/Tokyo", user.pk)] * 2)
        # The previous release writes without knowing the new columns.
        with connection.cursor() as c:
            c.execute("INSERT INTO cards_occasion (person_id, kind, label, day, month) VALUES (%s, 'wedding', '', 1, 5)",
                      [person.pk])
        self.assertEqual(Occasion.objects.filter(person=person.pk).count(), 3)

    def test_existing_cards_for_couples_still_say_ihr(self):
        old = self.migrate("0019_occasion_plural")
        user = old.get_model("auth", "User").objects.create(username="owner")
        model = old.get_model("cards", "Occasion")
        for kind in ("marriage", "wedding", "anniversary", "christmas"):
            model.objects.create(account=user, own_zone="UTC", recipient="Lena", kind=kind, day=1, month=5)
        rows = self.migrate("0020_occasion_voice").get_model("cards", "Occasion").objects
        self.assertEqual(dict(rows.values_list("kind", "plural")),
                         {"marriage": True, "wedding": True, "anniversary": False, "christmas": False})

    def test_deleting_an_account_leaves_nothing(self):
        def fill():
            user = User.objects.create_user("owner")
            device = Device.objects.create(owner=user, endpoint="x", keys={}, zone="UTC", hour=7, mode="local")
            o = Occasion.objects.create(account=user, own_zone="UTC", recipient="Team", kind="christmas", day=24, month=12)
            OccasionNotice.objects.create(device=device, occasion=o, year=2026, kind="local")
            return user
        with transaction.atomic():
            accounts.erase(fill())
        self.assertFalse(Occasion.objects.exists())
        fill()
        with connection.cursor() as c:  # as a previous release would, past the ORM
            c.execute("DELETE FROM cards_device")
            c.execute("DELETE FROM auth_user")
        self.assertFalse(Occasion.objects.exists() or Notice.objects.exists())
