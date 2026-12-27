"""Another hour for one entry, silent days, and reminders ahead of an occasion."""
import json
from unittest.mock import Mock, patch

from django.contrib.auth.models import User
from django.db import IntegrityError, connection, transaction
from django.test import TransactionTestCase

from .models import (Device, EarlyReminder, LeadNotice, Notice, Occasion, OccasionLead, OccasionNotice, Person,
                     ReminderChoice)
from .reminders import check_receipt, receipt
from .test_early import Base
from .test_reliability import ENV, berlin, failure


class Entries(Base):
    """Lena (15 March, device at 7:00) with a wedding anniversary on 20 June."""

    def setUp(self):
        super().setUp()
        self.early.delete()
        self.device.keys["sw"] = 4
        self.device.save()
        self.wedding = Occasion.objects.create(person=self.person, kind="wedding", day=20, month=6)

    def occasion(self, at, **data):
        with patch("cards.occasions.now", return_value=at), patch("cards.views.now", return_value=at):
            return self.client.post("/api/occasions/save", json.dumps({
                "id": self.wedding.pk, "person": self.person.pk, "kind": "wedding", "day": 20, "month": 6, **data}),
                content_type="application/json", secure=True)

    def next(self, at):
        return self.api("push-status", at).json()["next"]


@patch.dict("os.environ", ENV)
class ChoiceTests(Entries):
    def test_own_hour_for_one_person_only(self):
        other = Person.objects.create(owner=self.person.owner, name="Tom", day=15, month=3, zone="Europe/Berlin", theme="jade")
        shown = self.save(berlin(2027, 3, 1), remind=18).json()["people"]
        self.assertEqual({p["name"]: p["remind"] for p in shown}, {"Lena": 18, "Tom": "usual"})
        self.assertEqual([m["id"] for m in self.sent(self.run_at(berlin(2027, 3, 15, 7)))], [str(other.pk)])
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 17, 59)).called)
        self.assertEqual([m["id"] for m in self.sent(self.run_at(berlin(2027, 3, 15, 18)))], [str(self.person.pk)])
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 19)).called)

    def test_own_hour_in_every_mode_and_zone(self):
        ReminderChoice.objects.create(person=self.person, hour=18)
        for mode, zone, due in (
            ("local", "America/New_York", berlin(2027, 3, 15, 18)),
            # New York changed its clocks a day before, Berlin two weeks later.
            ("recipient", "America/New_York", berlin(2027, 3, 15, 23)),
            ("smart", "Europe/Berlin", berlin(2027, 3, 15, 18)),
            # The card in Shanghai ends at 17:01 here, so the day before counts.
            ("local", "Asia/Shanghai", berlin(2027, 3, 14, 18)),
        ):
            Notice.objects.all().delete()
            Device.objects.update(mode=mode)
            Person.objects.filter(pk=self.person.pk).update(zone=zone)
            self.assertEqual(self.next(berlin(2027, 3, 1))["at"], due.isoformat(), (mode, zone))
            self.assertEqual(self.run_at(due).call_count, 1, (mode, zone))

    def test_silent_day_sends_nothing_but_keeps_the_early_one(self):
        self.save(berlin(2027, 3, 1), remind="never", early=7)
        self.assertEqual(self.next(berlin(2027, 3, 1))["kind"], "early")
        self.assertEqual([m["k"] for m in self.sent(self.run_at(berlin(2027, 3, 8, 7)))], ["early"])
        for hour in (0, 7, 23):
            self.assertFalse(self.run_at(berlin(2027, 3, 15, hour)).called)
        status = self.api("push-status", berlin(2027, 3, 15, 12)).json()
        self.assertEqual((status["today"], self.api("push-reschedule", berlin(2027, 3, 15, 12)).json()["planned"]), ([], 0))
        self.assertEqual(self.api("push-status", berlin(2027, 3, 16, 12)).json()["missed"], [])

    def test_changes_never_repeat_what_was_sent(self):
        self.run_at(berlin(2027, 3, 15, 7))
        for remind in (18, "never", "usual", 9):
            self.save(berlin(2027, 3, 15, 8), remind=remind)
            for hour in (8, 9, 18):
                self.assertFalse(self.run_at(berlin(2027, 3, 15, hour)).called, remind)
        # Asked for again, then switched off: still known as sent.
        self.api("push-reschedule", berlin(2027, 3, 15, 8))
        self.save(berlin(2027, 3, 15, 8), remind="never")
        self.save(berlin(2027, 3, 15, 8), remind="usual")
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 10)).called)

    def test_open_reminders_follow_on_every_device(self):
        Device.objects.create(owner=self.person.owner, endpoint="https://fcm.googleapis.com/fcm/send/b",
                              keys=self.device.keys, zone="Europe/Berlin", hour=7, mode="local")
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=failure(503)))
        self.save(berlin(2027, 3, 15, 7, 0, 10), remind=18)
        self.assertEqual(set(Notice.objects.values_list("status", "due_at")), {("scheduled", berlin(2027, 3, 15, 18))})
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 12)).called)
        self.save(berlin(2027, 3, 15, 13), remind="never")
        self.assertFalse(Notice.objects.exists())
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 18)).called)

    def test_signed_up_too_late_then_a_later_hour(self):
        Device.objects.all().delete()
        self.api("device", berlin(2027, 3, 15, 12), **self.settings(7), sw=4)
        self.save(berlin(2027, 3, 15, 12), remind="never")
        self.save(berlin(2027, 3, 15, 12), remind="usual")
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 12, 1)).called)
        self.save(berlin(2027, 3, 15, 13), remind=18)
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 13)).called)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 18)).call_count, 1)

    def test_older_app_and_wrong_values_change_nothing(self):
        self.save(berlin(2027, 3, 1), remind=0)
        self.save(berlin(2027, 3, 1))
        for wrong in (24, -1, "7", 7.0, True, None, [], {}, "", "off"):
            self.assertEqual(self.save(berlin(2027, 3, 1), remind=wrong).status_code, 400, wrong)
            self.assertEqual(self.occasion(berlin(2027, 3, 1), remind=wrong).status_code, 400, wrong)
        self.assertEqual(ReminderChoice.objects.get().hour, 0)
        self.save(berlin(2027, 3, 1), remind="usual")
        self.assertFalse(ReminderChoice.objects.exists())

    def test_occasion_with_its_own_hour_and_silent(self):
        shown = self.occasion(berlin(2027, 6, 1), remind=20).json()["people"][0]["occasions"][0]
        self.assertEqual((shown["remind"], shown["early"]), (20, 0))
        self.assertFalse(self.run_at(berlin(2027, 6, 20, 7)).called)
        self.assertEqual(self.run_at(berlin(2027, 6, 20, 20)).call_count, 1)
        OccasionNotice.objects.all().delete()
        self.occasion(berlin(2027, 6, 1), remind="never")
        self.assertFalse(self.run_at(berlin(2027, 6, 20, 20)).called)

    def test_holidays_stay_one_reminder_at_the_usual_hour(self):
        self.occasion(berlin(2027, 6, 1), remind="never", early=7)
        shown = self.occasion(berlin(2027, 6, 1), kind="christmas", remind="never", early=7).json()
        self.assertEqual([(o["remind"], o["early"]) for o in shown["people"][0]["occasions"]], [("usual", 0)])
        self.assertFalse(ReminderChoice.objects.exists() or OccasionLead.objects.exists())
        self.assertEqual(self.run_at(berlin(2027, 12, 25, 7)).call_count, 1)


@patch.dict("os.environ", ENV)
class LeadTests(Entries):
    def test_sent_once_ahead_and_again_on_the_day(self):
        self.occasion(berlin(2027, 6, 1), early=7)
        self.assertEqual(self.next(berlin(2027, 6, 1)), dict(
            person=self.person.pk, occasion=self.wedding.pk, early=7, kind="early", date="2027-06-20",
            at=berlin(2027, 6, 13, 7).isoformat()))
        self.assertFalse(self.run_at(berlin(2027, 6, 13, 6, 59)).called)
        push = self.run_at(berlin(2027, 6, 13, 7))
        n = LeadNotice.objects.get()
        self.assertEqual(self.sent(push), [{
            "id": str(self.person.pk), "y": 2027, "k": "early", "r": receipt(n), "o": str(self.wedding.pk),
            "e": "2027-06-20", "x": int(berlin(2027, 6, 20).timestamp())}])
        self.assertEqual(push.call_args.kwargs["headers"]["Topic"], f"sealdayl{n.pk}")
        self.assertEqual(check_receipt(receipt(n)), n)
        self.assertFalse(self.run_at(berlin(2027, 6, 14, 7)).called)
        self.assertEqual([m["k"] for m in self.sent(self.run_at(berlin(2027, 6, 20, 7)))], ["local"])

    def test_names_and_labels_only_if_the_device_shows_them(self):
        Occasion.objects.update(kind="custom", label="Umzug")
        OccasionLead.objects.create(occasion=self.wedding, days=7)
        plain = self.sent(self.run_at(berlin(2027, 6, 13, 7)))[0]
        self.assertFalse({"name", "l", "w"} & set(plain))
        LeadNotice.objects.all().delete()
        self.device.keys["showName"] = True
        self.device.save()
        named = self.sent(self.run_at(berlin(2027, 6, 13, 7)))[0]
        self.assertEqual((named["name"], named["l"], named["w"]), ("Lena", "Umzug", "custom"))

    def test_older_service_worker_gets_none(self):
        OccasionLead.objects.create(occasion=self.wedding, days=7)
        self.device.keys["sw"] = 3
        self.device.save()
        self.assertFalse(self.api("push-status", berlin(2027, 6, 1)).json()["leadReady"])
        self.assertFalse(self.run_at(berlin(2027, 6, 13, 7)).called)

    def test_recipient_of_its_own_once_and_with_its_own_hour(self):
        own = Occasion.objects.create(account=self.person.owner, own_zone="Asia/Tokyo", recipient="Familie Muster",
                                      kind="custom", label="Fest", day=2, month=1, year=2028)
        OccasionLead.objects.create(occasion=own, days=3)
        ReminderChoice.objects.create(occasion=own, hour=9)
        self.assertFalse(self.run_at(berlin(2026, 12, 30, 9)).called)
        self.assertFalse(self.run_at(berlin(2027, 12, 30, 7)).called)
        self.assertEqual(self.sent(self.run_at(berlin(2027, 12, 30, 9)))[0]["id"], "0")

    def test_new_date_zone_and_days(self):
        self.occasion(berlin(2027, 6, 1), early=7)
        self.run_at(berlin(2027, 6, 13, 7))
        at = berlin(2027, 6, 13, 8)
        self.occasion(at)  # an older app does not send the field
        self.save(at, zone="Europe/London")
        self.assertFalse(self.run_at(berlin(2027, 6, 13, 9)).called)
        self.occasion(at, early=7, day=25)
        self.assertEqual(self.run_at(berlin(2027, 6, 18, 7)).call_count, 1)
        self.occasion(berlin(2027, 6, 18, 8), early=0, day=25)
        self.assertFalse(OccasionLead.objects.exists() or LeadNotice.objects.exists())
        for wrong in (1, "7", True, None):
            self.assertEqual(self.occasion(at, early=wrong).status_code, 400, wrong)

    def test_retry_and_expiry(self):
        OccasionLead.objects.create(occasion=self.wedding, days=3)
        self.run_at(berlin(2027, 6, 17, 7), Mock(side_effect=failure(503)))
        self.assertEqual(LeadNotice.objects.get().status, "retry")
        LeadNotice.objects.update(retry_at=berlin(2027, 6, 25))
        self.run_at(berlin(2027, 6, 20))
        self.assertEqual(LeadNotice.objects.get().status, "expired")


class ChoiceDatabaseTests(TransactionTestCase):
    def fill(self):
        user = User.objects.create_user("owner")
        person = Person.objects.create(owner=user, name="Lena", day=15, month=3, zone="UTC", theme="jade")
        occasion = Occasion.objects.create(person=person, kind="wedding", day=1, month=5)
        device = Device.objects.create(owner=user, endpoint="x", keys={"sw": 4}, zone="UTC", hour=7, mode="local")
        lead = OccasionLead.objects.create(occasion=occasion, days=7)
        LeadNotice.objects.create(device=device, lead=lead, year=2027, kind="early")
        ReminderChoice.objects.create(person=person, hour=9)
        ReminderChoice.objects.create(occasion=occasion, muted=True)
        return user, person, occasion

    def test_previous_release_can_delete_what_they_refer_to(self):
        for table, left in (("cards_device", (1, 0, 2)), ("cards_occasion", (0, 0, 1)), ("cards_person", (0, 0, 0))):
            user, *_ = self.fill()
            with connection.cursor() as c:
                c.execute(f"DELETE FROM {table}")
            self.assertEqual((OccasionLead.objects.count(), LeadNotice.objects.count(), ReminderChoice.objects.count()),
                             left, table)
            user.delete()

    def test_exactly_one_subject(self):
        _, person, occasion = self.fill()
        ReminderChoice.objects.all().delete()
        for wrong in ({}, dict(person=person, occasion=occasion)):
            with self.assertRaises(IntegrityError), transaction.atomic():
                ReminderChoice.objects.create(hour=8, **wrong)

    def test_state_notices_every_change(self):
        user, person, occasion = self.fill()
        self.client.force_login(user)

        def read(tag=""):
            return self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag)
        tag = read()["ETag"]
        self.assertEqual(read(tag).status_code, 304)
        for change in (lambda: ReminderChoice.objects.filter(person=person).update(hour=10),
                       lambda: ReminderChoice.objects.filter(occasion=occasion).delete(),
                       lambda: OccasionLead.objects.update(days=3)):
            change()
            fresh = read(tag)
            self.assertEqual(fresh.status_code, 200)
            tag = fresh["ETag"]
