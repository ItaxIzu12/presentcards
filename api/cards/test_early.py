"""The extra reminder some days before a birthday: own table, own text, no resends."""
import json
from unittest.mock import Mock, patch

from django.contrib.auth.models import User
from django.db import connection
from django.test import TransactionTestCase

import healthcheck
from .models import Bucket, Device, EarlyNotice, EarlyReminder, Notice, Person
from .reminders import check_receipt, receipt
from .test_own_account import post
from .test_reliability import ENV, ReliabilityTests, berlin, failure


class Base(ReliabilityTests):
    """The set-up of the birthday tests (Lena, 15 March) with a reminder 7 days ahead."""

    def setUp(self):
        super().setUp()
        self.device.keys["sw"] = 3
        self.device.save()
        self.early = EarlyReminder.objects.create(person=self.person, days=7)

    def sent(self, push):
        return [json.loads(c.kwargs["data"]) for c in push.call_args_list]

    def save(self, at, **data):
        return self.api("save", at, **{"id": self.person.pk, "name": "Lena", "day": 15, "month": 3,
                                       "zone": "Europe/Berlin", "theme": "jade", **data})


# The birthday tests themselves run in test_reliability.py.
for name in [n for n in dir(ReliabilityTests) if n.startswith("test_")]:
    setattr(Base, name, None)


@patch.dict("os.environ", ENV)
class EarlyReminderTests(Base):
    def test_sent_once_ahead_and_again_on_the_birthday(self):
        self.assertFalse(self.run_at(berlin(2027, 3, 8, 6, 59)).called)
        push = self.run_at(berlin(2027, 3, 8, 7))
        n = EarlyNotice.objects.get()
        self.assertEqual(self.sent(push), [{
            "id": str(self.person.pk), "y": 2027, "k": "early", "r": receipt(n), "e": "2027-03-15",
            "x": int(berlin(2027, 3, 15).timestamp())}])
        self.assertEqual(push.call_args.kwargs["headers"]["Topic"], f"sealdaye{n.pk}")
        self.assertEqual((n.status, n.due_at), ("delivered", berlin(2027, 3, 8, 7)))
        for quiet in (berlin(2027, 3, 8, 7, 1), berlin(2027, 3, 9, 7), berlin(2027, 3, 14, 7)):
            self.assertFalse(self.run_at(quiet).called)
        self.assertEqual(self.sent(self.run_at(berlin(2027, 3, 15, 7)))[0]["k"], "local")
        self.assertEqual(self.client.post("/api/push-receipt", {"r": receipt(n)}, content_type="application/json",
                                          secure=True).status_code, 200)
        n.refresh_from_db()
        self.assertIsNotNone(n.received)

    def test_never_counts_as_the_birthday_reminder(self):
        EarlyReminder.objects.update(days=3)
        self.run_at(berlin(2027, 3, 12, 7))
        at = berlin(2027, 3, 15, 6)
        with patch("cards.views.now", return_value=at):
            person = self.client.get("/api/state", secure=True).json()["people"][0]
        self.assertNotIn("reminder", person)
        self.assertEqual([r["status"] for r in self.api("push-status", at).json()["today"]], ["planned"])
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=failure(400)))
        self.assertEqual(self.api("push-status", berlin(2027, 3, 16, 9)).json()["missed"],
                         [dict(person=self.person.pk, date="2027-03-15")])

    def test_name_only_if_the_device_shows_names(self):
        self.assertNotIn("name", self.sent(self.run_at(berlin(2027, 3, 8, 7)))[0])
        EarlyNotice.objects.all().delete()
        self.device.keys["showName"] = True
        self.device.save()
        self.assertEqual(self.sent(self.run_at(berlin(2027, 3, 8, 7)))[0]["name"], "Lena")

    def test_older_service_worker_gets_none(self):
        for keys in ({"sw": 2}, {}):
            self.device.keys = {"auth": "a", "p256dh": "b", **keys}
            self.device.save()
            status = self.api("push-status", berlin(2027, 3, 1)).json()
            self.assertEqual((status["earlyReady"], status["next"]["kind"]), (False, "local"))
            self.assertFalse(self.run_at(berlin(2027, 3, 8, 7)).called)
        self.api("sync", berlin(2027, 3, 8, 9), zone="Europe/Berlin", sw=3)
        self.assertEqual(self.run_at(berlin(2027, 3, 8, 9)).call_count, 1)

    def test_chosen_late_sends_nothing_at_once(self):
        self.early.delete()
        self.assertEqual(self.save(berlin(2027, 3, 12, 12), early=7).json()["people"][0]["early"], 7)
        for day in (12, 13, 14):
            self.assertFalse(self.run_at(berlin(2027, 3, day, 12)).called, day)
        self.assertEqual(healthcheck.overdue(berlin(2027, 3, 12, 12)), 0)

    def test_new_year_leap_day_daylight_saving_and_zones(self):
        def due(day, month, days, at, zone="Europe/Berlin"):
            Person.objects.filter(pk=self.person.pk).update(day=day, month=month, zone=zone)
            EarlyReminder.objects.update(days=days)
            EarlyNotice.objects.all().delete()
            push = self.run_at(at)
            return self.sent(push)[0]["e"] if push.called else None
        self.assertEqual(due(3, 1, 7, berlin(2026, 12, 27, 7)), "2027-01-03")
        self.assertIsNone(due(3, 1, 7, berlin(2026, 12, 26, 7)))
        self.assertEqual(due(29, 2, 14, berlin(2027, 2, 14, 7)), "2027-02-28")
        self.assertEqual(due(29, 2, 14, berlin(2028, 2, 15, 7)), "2028-02-29")
        self.assertEqual(due(31, 3, 7, berlin(2027, 3, 24, 7)), "2027-03-31")  # the clock changes on 28 March
        # The hour and day count here, the date is the birthday there.
        for zone in ("Pacific/Kiritimati", "Pacific/Pago_Pago"):
            self.assertIsNone(due(15, 3, 3, berlin(2027, 3, 12, 6, 59), zone))
            self.assertEqual(due(15, 3, 3, berlin(2027, 3, 12, 7), zone), "2027-03-15")

    def test_mode_does_not_matter(self):
        for mode in ("smart", "recipient", "local"):
            Device.objects.update(mode=mode)
            EarlyNotice.objects.all().delete()
            Person.objects.update(zone="America/New_York")
            self.assertEqual(self.run_at(berlin(2027, 3, 8, 7)).call_count, 1, mode)

    def test_retry_expiry_and_outage(self):
        self.run_at(berlin(2027, 3, 8, 7), Mock(side_effect=failure(503)))
        self.assertEqual(EarlyNotice.objects.get().status, "retry")
        # Tried again even after the day on which a new one may be created.
        self.assertEqual(self.run_at(berlin(2027, 3, 11, 7)).call_count, 1)
        EarlyNotice.objects.update(status="retry", delivered=None, retry_at=berlin(2027, 3, 20))
        self.run_at(berlin(2027, 3, 15, 0, 0))
        self.assertEqual(EarlyNotice.objects.get().status, "expired")
        EarlyNotice.objects.all().delete()
        # Down on the day itself: sent the same day, dropped later.
        self.assertEqual(self.run_at(berlin(2027, 3, 8, 20)).call_count, 1)
        EarlyNotice.objects.all().delete()
        self.assertFalse(self.run_at(berlin(2027, 3, 9, 7)).called)

    def test_overdue_and_failed_are_reported(self):
        self.assertEqual(healthcheck.overdue(berlin(2027, 3, 8, 7, 4)), 0)
        self.assertEqual(healthcheck.overdue(berlin(2027, 3, 8, 7, 6)), 1)
        EarlyNotice.objects.create(device=self.device, early=self.early, year=2027, kind="early",
                                   status="failed", due_at=berlin(2027, 3, 8, 7))
        self.assertEqual(healthcheck.report(berlin(2027, 3, 8, 8))["failed"], 1)

    def test_next_reminder_and_new_hour(self):
        self.assertEqual(self.api("push-status", berlin(2027, 3, 1)).json()["next"], dict(
            person=self.person.pk, early=7, kind="early", date="2027-03-15", at=berlin(2027, 3, 8, 7).isoformat()))
        self.run_at(berlin(2027, 3, 8, 7), Mock(side_effect=failure(503)))
        self.api("device", berlin(2027, 3, 8, 7, 0, 10), **self.settings(10), sw=3)
        self.assertFalse(self.run_at(berlin(2027, 3, 8, 9)).called)
        self.assertEqual(self.run_at(berlin(2027, 3, 8, 10)).call_count, 1)
        # "Heute erneut erinnern" is about today, not about a day ahead.
        self.assertEqual(self.api("push-reschedule", berlin(2027, 3, 8, 11)).json()["planned"], 0)

    def test_new_date_or_days_start_afresh_and_new_zone_never_repeats(self):
        self.run_at(berlin(2027, 3, 8, 7))
        at = berlin(2027, 3, 8, 8)
        self.save(at)  # an older app does not send the field
        self.save(at, early=7, zone="Europe/London")
        self.assertEqual((EarlyReminder.objects.get().days, EarlyNotice.objects.get().status), (7, "delivered"))
        self.assertFalse(self.run_at(berlin(2027, 3, 8, 9)).called)
        self.save(at, early=3, zone="Europe/London")
        self.assertEqual(self.run_at(berlin(2027, 3, 12, 7)).call_count, 1)
        self.save(berlin(2027, 3, 12, 8), early=3, day=20, zone="Europe/London")
        self.assertFalse(EarlyNotice.objects.exclude(kind__contains="@").exists())
        self.assertEqual(self.run_at(berlin(2027, 3, 17, 7)).call_count, 1)
        self.save(berlin(2027, 3, 17, 8), early=0, day=20, zone="Europe/London")
        self.assertFalse(EarlyReminder.objects.exists() or EarlyNotice.objects.exists())

    def test_invalid_days_change_nothing(self):
        Notice.objects.create(device=self.device, person=self.person, year=2027, kind="local", status="failed")
        for wrong in (1, -3, 8, 365, "7", 7.0, True, False, None, [7]):
            self.assertEqual(self.save(berlin(2027, 3, 1), early=wrong, day=16).status_code, 400, wrong)
        self.assertEqual((EarlyReminder.objects.get().days, Notice.objects.count()), (7, 1))
        created = self.api("save", berlin(2027, 3, 1), name="Neu", day=1, month=5, zone="UTC", theme="jade", early=14)
        self.assertEqual(sorted(p["early"] for p in created.json()["people"]), [7, 14])

    def test_receipts_of_the_tables_never_mix(self):
        common = dict(id=77, device=self.device, year=2027, due_at=berlin(2027, 3, 8, 7))
        n = Notice.objects.create(person=self.person, kind="local", **common)
        e = EarlyNotice.objects.create(early=self.early, kind="early", **common)
        self.assertEqual((check_receipt(receipt(n)), check_receipt(receipt(e))), (n, e))

    def test_card_and_logs_never_tell(self):
        with patch("cards.views.now", return_value=berlin(2027, 3, 15, 9)):
            link = self.client.get("/api/state", secure=True).json()["people"][0]["link"]
            Bucket.objects.all().delete()
            card = post(self.client, "/api/card", link=link).json()
        self.assertEqual(set(card), {"name", "theme", "headline", "message", "signature", "senders", "expires"})
        with self.assertLogs(level="DEBUG") as logs:
            self.run_at(berlin(2027, 3, 8, 7), Mock(side_effect=failure(400)))
        for word in ("Lena", "fcm", "03-15"):
            self.assertNotIn(word, "\n".join(logs.output))


class EarlyDatabaseTests(TransactionTestCase):
    """What the previous release does after a rollback, without knowing the tables."""

    def fill(self):
        user = User.objects.create_user("owner")
        person = Person.objects.create(owner=user, name="Lena", day=15, month=3, zone="UTC", theme="jade")
        device = Device.objects.create(owner=user, endpoint="x", keys={"sw": 3}, zone="UTC", hour=7, mode="local")
        early = EarlyReminder.objects.create(person=person, days=7)
        EarlyNotice.objects.create(device=device, early=early, year=2027, kind="early")
        return user

    def test_deleting_past_the_orm_leaves_nothing(self):
        for table, left in (("cards_device", (1, 0)), ("cards_person", (0, 0))):
            user = self.fill()
            with connection.cursor() as c:
                c.execute(f"DELETE FROM {table}")
            self.assertEqual((EarlyReminder.objects.count(), EarlyNotice.objects.count()), left, table)
            user.delete()

    def test_state_notices_a_changed_choice(self):
        self.client.force_login(self.fill())

        def read(tag=""):
            return self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag)
        tag = read()["ETag"]
        self.assertEqual(read(tag).status_code, 304)
        EarlyReminder.objects.update(days=3)
        fresh = read(tag)
        self.assertEqual(fresh.json()["people"][0]["early"], 3)
        EarlyReminder.objects.all().delete()
        self.assertEqual(read(fresh["ETag"]).json()["people"][0]["early"], 0)
