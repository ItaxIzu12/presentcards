"""Occasions besides the birthday: own data, own reminders. Their cards: test_occasion_cards.py."""
import json
from unittest.mock import Mock, patch

from django.contrib.auth.models import User
from django.db import connection
from django.test import TransactionTestCase

import healthcheck
import worker
from .models import Bucket, Device, Notice, Occasion, OccasionNotice, Person
from .reminders import check_receipt, receipt
from .test_own_account import post, rows
from .test_reliability import ENV, ReliabilityTests, berlin, failure


class Base(ReliabilityTests):
    """The set-up of the birthday tests plus one wedding anniversary on 12 June."""

    def setUp(self):
        super().setUp()
        self.device.keys["sw"] = 2
        self.device.save()
        self.occasion = self.add("wedding", 12, 6)

    def add(self, kind, day, month, label="", person=None):
        return Occasion.objects.create(person=person or self.person, kind=kind, label=label, day=day, month=month)

    def sent(self, push):
        return [json.loads(c.kwargs["data"]) for c in push.call_args_list]


# The birthday tests themselves run in test_reliability.py.
for name in [n for n in dir(ReliabilityTests) if n.startswith("test_")]:
    setattr(Base, name, None)


@patch.dict("os.environ", ENV)
class OccasionReminderTests(Base):
    def test_sent_once_on_the_day_and_confirmed(self):
        self.assertFalse(self.run_at(berlin(2027, 6, 12, 6, 59)).called)
        push = self.run_at(berlin(2027, 6, 12, 7))
        n = OccasionNotice.objects.get()
        self.assertEqual(self.sent(push), [{
            "id": str(self.person.pk), "o": str(self.occasion.pk), "y": 2027, "k": "local",
            "r": receipt(n), "x": int(berlin(2027, 6, 13, 0, 1).timestamp())}])
        self.assertEqual(push.call_args.kwargs["headers"]["Topic"], f"sealdayo{n.pk}")
        self.assertEqual((n.status, n.due_at, n.received), ("delivered", berlin(2027, 6, 12, 7), None))
        self.assertFalse(self.run_at(berlin(2027, 6, 12, 7, 1)).called)
        self.assertFalse(Notice.objects.exists())
        self.assertEqual(self.client.post("/api/push-receipt", {"r": receipt(n)}, content_type="application/json",
                                          secure=True).status_code, 200)
        n.refresh_from_db()
        self.assertIsNotNone(n.received)

    def test_name_and_label_only_if_the_device_shows_names(self):
        custom = self.add("custom", 12, 6, "Todestag von Opa")
        hidden = json.dumps(self.sent(self.run_at(berlin(2027, 6, 12, 7))), ensure_ascii=False)
        for word in ("Lena", "Opa", "wedding", "custom"):
            self.assertNotIn(word, hidden)
        OccasionNotice.objects.all().delete()
        self.device.keys["showName"] = True
        self.device.save()
        shown = {p["o"]: p for p in self.sent(self.run_at(berlin(2027, 6, 12, 7)))}
        self.assertEqual((shown[str(custom.pk)]["name"], shown[str(custom.pk)]["l"]), ("Lena", "Todestag von Opa"))
        self.assertEqual(shown[str(self.occasion.pk)]["w"], "wedding")

    def test_birthday_and_two_occasions_on_one_day(self):
        self.add("wedding", 15, 3)
        self.add("custom", 15, 3, "Umzug")
        push = self.run_at(berlin(2027, 3, 15, 7))
        self.assertEqual(sorted(p.get("o", "") != "" for p in self.sent(push)), [False, True, True])
        self.assertEqual(len({c.kwargs["headers"]["Topic"] for c in push.call_args_list}), 3)
        rows_ = self.api("push-status", berlin(2027, 3, 15, 8)).json()["today"]
        self.assertEqual([(r["person"], "occasion" in r, r["status"]) for r in rows_],
                         [(self.person.pk, False, "delivered")] + [(self.person.pk, True, "delivered")] * 2)
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 8)).called)

    def test_old_service_worker_gets_no_occasions(self):
        self.device.keys.pop("sw")
        self.device.save()
        status = self.api("push-status", berlin(2027, 6, 1)).json()
        self.assertEqual((status["occasionsReady"], status["next"]["person"], "occasion" in status["next"]),
                         (False, self.person.pk, False))
        self.assertFalse(self.run_at(berlin(2027, 6, 12, 7)).called)
        with patch("cards.views.now", return_value=berlin(2027, 6, 12, 8)):
            self.assertEqual(self.api("push-status", berlin(2027, 6, 12, 8)).json()["today"], [])
        self.assertEqual(healthcheck.overdue(berlin(2027, 6, 12, 12)), 0)
        # Opening the app reports the new version; the day is caught up.
        self.api("sync", berlin(2027, 6, 12, 9), zone="Europe/Berlin", sw=2)
        self.assertEqual(self.run_at(berlin(2027, 6, 12, 9)).call_count, 1)

    def test_version_is_validated_and_kept(self):
        for wrong in ("2", True, 0, 1.5, None):
            self.assertEqual(self.api("sync", berlin(2027, 6, 1), zone="UTC", sw=wrong).status_code, 400, wrong)
        self.api("sync", berlin(2027, 6, 1), zone="Europe/Berlin")
        self.api("device", berlin(2027, 6, 1), **self.settings(9), sw=2)
        self.device.refresh_from_db()
        self.assertEqual((self.device.keys["sw"], self.device.hour), (2, 9))
        push = self.run_at(berlin(2027, 6, 12, 9))
        self.assertEqual(push.call_args.kwargs["subscription_info"]["keys"], {"auth": "a", "p256dh": "b"})

    def test_leap_day_daylight_saving_and_zone(self):
        self.occasion.delete()
        self.add("custom", 29, 2, "Schalttag")
        self.assertFalse(self.run_at(berlin(2027, 2, 27, 7)).called)
        self.assertEqual(self.run_at(berlin(2027, 2, 28, 7)).call_count, 1)
        self.assertFalse(self.run_at(berlin(2028, 2, 28, 7)).called)
        self.assertEqual(self.run_at(berlin(2028, 2, 29, 7)).call_count, 1)
        self.add("nameday", 28, 3)  # The clock jumps from 2 to 3 on this day in 2027.
        self.device.hour = 2
        self.device.save()
        self.run_at(berlin(2027, 3, 28, 3))
        self.assertEqual(OccasionNotice.objects.get(occasion__kind="nameday").due_at, berlin(2027, 3, 28, 3))
        # In Tokyo the day is over at 16:01 in Berlin (summer time: 17:01).
        far = Person.objects.create(owner=self.user, name="Yuki", day=1, month=1, zone="Asia/Tokyo", theme="jade")
        self.add("wedding", 1, 7, person=far)
        self.device.hour = 7
        self.device.save()
        self.assertFalse(self.run_at(berlin(2027, 7, 1, 17, 2)).called)

    def test_retry_failure_expiry_and_outage(self):
        self.run_at(berlin(2027, 6, 12, 7), Mock(side_effect=failure(503)))
        n = OccasionNotice.objects.get()
        self.assertEqual((n.status, n.error), ("retry", "503"))
        self.assertEqual(self.run_at(berlin(2027, 6, 12, 7, 1)).call_count, 1)
        OccasionNotice.objects.update(status="retry", delivered=None, retry_at=berlin(2027, 6, 14))
        self.run_at(berlin(2027, 6, 13, 0, 1))
        self.assertEqual(OccasionNotice.objects.get().status, "expired")
        missed = self.api("push-status", berlin(2027, 6, 13, 8)).json()["missed"]
        self.assertEqual(missed, [dict(person=self.person.pk, occasion=self.occasion.pk, date="2027-06-12")])
        OccasionNotice.objects.all().delete()
        self.run_at(berlin(2027, 6, 11))
        self.assertFalse(self.run_at(berlin(2027, 6, 14)).called)
        self.assertEqual(OccasionNotice.objects.get().error, "outage")

    def test_overdue_occasions_are_reported(self):
        self.assertEqual(healthcheck.overdue(berlin(2027, 6, 12, 7, 4)), 0)
        self.assertEqual(healthcheck.overdue(berlin(2027, 6, 12, 7, 6)), 1)
        OccasionNotice.objects.create(device=self.device, occasion=self.occasion, year=2027, kind="local",
                                      status="failed", due_at=berlin(2027, 6, 12, 7))
        self.assertEqual(healthcheck.report(berlin(2027, 6, 12, 8))["failed"], 1)

    def test_asking_again_and_new_hour(self):
        self.run_at(berlin(2027, 6, 12, 7))
        self.assertEqual(self.api("push-reschedule", berlin(2027, 6, 12, 8)).json()["planned"], 1)
        self.api("device", berlin(2027, 6, 12, 8), **self.settings(10), sw=2)
        self.assertFalse(self.run_at(berlin(2027, 6, 12, 9)).called)
        self.assertEqual(self.sent(self.run_at(berlin(2027, 6, 12, 10)))[0]["a"], 1)

    def test_receipts_of_the_two_tables_never_mix(self):
        common = dict(device=self.device, year=2027, kind="local", due_at=berlin(2027, 6, 12, 7))
        n = Notice.objects.create(id=77, person=self.person, **common)
        o = OccasionNotice.objects.create(id=77, occasion=self.occasion, **common)
        self.assertNotEqual(receipt(n), receipt(o))
        self.assertEqual((check_receipt(receipt(n)), check_receipt(receipt(o))), (n, o))

    def test_new_date_starts_afresh_and_new_zone_never_repeats(self):
        self.run_at(berlin(2027, 6, 12, 7))
        change = dict(person=self.person.pk, id=self.occasion.pk, kind="wedding", month=6)
        with patch("cards.occasions.now", return_value=berlin(2027, 6, 12, 8)):
            self.assertEqual(post(self.client, "/api/occasions/save", day=12, **change).status_code, 200)
            self.assertEqual(OccasionNotice.objects.count(), 1)
        person = {"id": self.person.pk, "name": "Lena", "day": 15, "month": 3, "theme": "jade"}
        self.assertEqual(self.api("save", berlin(2027, 6, 12, 8), **person, zone="Europe/London").status_code, 200)
        self.assertEqual(OccasionNotice.objects.get().status, "delivered")
        OccasionNotice.objects.update(status="failed", delivered=None)
        self.api("save", berlin(2027, 6, 12, 8), **person, zone="Europe/Paris")
        self.assertFalse(OccasionNotice.objects.exists())
        self.run_at(berlin(2027, 6, 12, 9))
        with patch("cards.occasions.now", return_value=berlin(2027, 6, 12, 10)):
            post(self.client, "/api/occasions/save", day=13, **change)
        # Set aside for the old date, so nothing counts for the new one.
        self.assertEqual(OccasionNotice.objects.get().kind, "local@0612")
        self.assertEqual(self.run_at(berlin(2027, 6, 13, 7)).call_count, 1)

    def test_logs_hold_no_label(self):
        self.add("custom", 12, 6, "Todestag von Opa")
        self.device.keys["showName"] = True
        self.device.save()
        with self.assertLogs(level="DEBUG") as logs:
            self.run_at(berlin(2027, 6, 12, 7), Mock(side_effect=failure(400)))
        for word in ("Opa", "Lena", "fcm"):
            self.assertNotIn(word, "\n".join(logs.output))


class OccasionApiTests(Base):
    def save(self, **data):
        return post(self.client, "/api/occasions/save", **{
            "person": self.person.pk, "kind": "custom", "label": "Umzug", "day": 1, "month": 5, **data})

    def occasions(self, response):
        return response.json()["people"][0]["occasions"]

    def test_create_change_delete(self):
        response = self.save(label="  Einzug \n in Wien ")
        self.assertEqual(response.status_code, 200)
        first = self.occasions(response)[0]
        self.assertEqual({k: first[k] for k in ("kind", "label", "day", "month")},
                         dict(kind="custom", label="Einzug in Wien", day=1, month=5))
        self.assertEqual(set(first), {
            "id", "kind", "label", "day", "month", "year", "on", "start", "expires", "once", "past", "region",
            "recipient", "theme", "language", "plural", "formal", "we", "headline", "message", "closing", "signature", "senders", "link", "early", "remind", "rule", "every"})
        changed = self.occasions(self.save(id=first["id"], kind="nameday", label="", day=2))
        self.assertEqual([(o["kind"], o["label"], o["day"]) for o in changed],
                         [("nameday", "", 2), ("wedding", "", 12)])
        left = self.occasions(post(self.client, "/api/occasions/delete", id=first["id"]))
        self.assertEqual([o["id"] for o in left], [self.occasion.pk])

    def test_invalid_input(self):
        before = rows()
        for wrong in (dict(kind="birthday"), dict(kind=["custom"]), dict(label=""), dict(label="   "), dict(label="x" * 61),
                      dict(label="a\0b"), dict(label=5), dict(kind="wedding"), dict(day=31, month=4), dict(day=0),
                      dict(day="1"), dict(day=True), dict(month=13), dict(person="1"), dict(id=0), dict(year=1999), dict(year="2027"),
                      dict(theme="onyx"), dict(theme="fir"), dict(language="fr"), dict(region="de"),
                      dict(headline="x" * 91), dict(message="x" * 1201), dict(closing="x" * 61), dict(signature="x" * 61),
                      dict(recipient="x" * 81), dict(message=None), dict(salt="x")):
            self.assertEqual(self.save(**wrong).status_code, 400, wrong)
        self.assertEqual(self.save(id=10**9).status_code, 404)
        self.assertEqual(self.save(person=10**9).status_code, 404)
        self.assertEqual(post(self.client, "/api/occasions/other").status_code, 404)
        self.assertEqual(post(self.client, "/api/occasions/delete", id=self.occasion.pk, x=1).status_code, 400)
        self.assertEqual(self.client.get("/api/occasions/save", secure=True).status_code, 405)
        self.assertEqual(self.save(day=29, month=2).status_code, 200)
        Occasion.objects.exclude(pk=self.occasion.pk).delete()
        self.assertEqual(rows(), before)

    def test_limit_per_person(self):
        for day in range(9):
            self.assertEqual(self.save(day=day + 2).status_code, 200)
        self.assertEqual(self.save().status_code, 409)
        self.assertEqual(self.save(id=self.occasion.pk).status_code, 200)

    def test_birthday_card_never_contains_occasions(self):
        with patch("cards.views.now", return_value=berlin(2027, 3, 15, 9)):
            link = self.client.get("/api/state", secure=True).json()["people"][0]["link"]
            Bucket.objects.all().delete()
            card = post(self.client, "/api/card", link=link).json()
        self.assertEqual(set(card), {"name", "theme", "headline", "message", "signature", "senders", "expires"})


class OccasionDatabaseTests(TransactionTestCase):
    """What the previous release does after a rollback, without knowing the tables."""

    def fill(self):
        user = User.objects.create_user("owner")
        person = Person.objects.create(owner=user, name="Lena", day=15, month=3, zone="UTC", theme="jade")
        device = Device.objects.create(owner=user, endpoint="x", keys={"sw": 2}, zone="UTC", hour=7, mode="local")
        occasion = Occasion.objects.create(person=person, kind="wedding", day=1, month=1)
        OccasionNotice.objects.create(device=device, occasion=occasion, year=2027, kind="local")
        return user, person, device

    def test_deleting_past_the_orm_leaves_nothing(self):
        for table, left in (("cards_device", (1, 0)), ("cards_person", (0, 0))):
            user, person, device = self.fill()
            with connection.cursor() as c:
                c.execute(f"DELETE FROM {table}")
            self.assertEqual((Occasion.objects.count(), OccasionNotice.objects.count()), left, table)
            user.delete()

    def test_state_notices_changed_occasions(self):
        user, person, _ = self.fill()
        self.client.force_login(user)

        def read(tag=""):
            return self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag)
        tag = read()["ETag"]
        self.assertEqual(read(tag).status_code, 304)
        Occasion.objects.update(day=2)
        fresh = read(tag)
        self.assertEqual(fresh.json()["people"][0]["occasions"][0]["day"], 2)
        Occasion.objects.all().delete()
        self.assertEqual(read(fresh["ETag"]).json()["people"][0]["occasions"], [])
