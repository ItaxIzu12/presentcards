"""One reminder per device, holiday and year, whatever happens around it. Push is simulated."""
import threading
from unittest.mock import Mock, patch

from django.contrib.auth.models import User
from django.db import connection
from django.test import TransactionTestCase

import healthcheck
import worker
from . import holidays
from .models import Device, HolidayNotice, Notice, Occasion, OccasionNotice, Person
from .reminders import check_receipt, receipt
from .test_occasions import Base
from .test_reliability import ENV, ReliabilityTests, berlin, failure

XMAS = berlin(2026, 12, 25, 7)


class HolidayBase(Base):
    def setUp(self):
        super().setUp()
        Occasion.objects.all().delete()

    def friend(self, name, zone="Europe/Berlin", kind="christmas", region=""):
        p = Person.objects.create(owner=self.user, name=name, day=1, month=8, zone=zone, theme="jade")
        return Occasion.objects.create(person=p, kind=kind, day=25, month=12, region=region)

    def cards(self, count, kind="christmas"):
        return [self.friend(f"Person {i}", kind=kind) for i in range(count)]

    def restart(self, t):
        with patch("worker.now", return_value=t), patch("worker.webpush") as push:
            worker.tick(starting=True)
        self.client.force_login(self.user)
        return push

    def total(self, times):
        return sum(self.run_at(t).call_count for t in times)

    def set(self, **fields):
        Device.objects.filter(pk=self.device.pk).update(**fields)
        self.device.refresh_from_db()


@patch.dict("os.environ", ENV)
class OnePushTests(HolidayBase):
    def test_ten_christmas_cards_are_one_push_per_device(self):
        self.cards(9)
        Occasion.objects.create(account=self.user, own_zone="Europe/Berlin", recipient="Familie Müller",
                                kind="christmas", day=25, month=12)
        second = self.add_device("b")
        second.keys["sw"] = 3
        second.save()
        push = self.run_at(XMAS)
        self.assertEqual(sorted(c.kwargs["subscription_info"]["endpoint"][-1] for c in push.call_args_list), ["a", "b"])
        sent = self.sent(push)
        self.assertEqual({(p["w"], p["g"], p["h"], p["n"], p["y"]) for p in sent}, {("christmas", 1, "christmas", 10, 2026)})
        self.assertEqual({c.kwargs["headers"]["Topic"] for c in push.call_args_list}, {"sealdaygchristmas2026"})
        self.assertEqual(self.total(berlin(2026, 12, 25, h) for h in range(8, 24)), 0)
        self.assertEqual(HolidayNotice.objects.count(), 2)
        self.assertFalse(OccasionNotice.objects.exists())

    def test_opening_the_app_ten_times_sends_nothing_more(self):
        self.cards(10)
        self.assertEqual(self.run_at(XMAS).call_count, 1)
        for minute in range(10):
            t = berlin(2026, 12, 25, 9, minute)
            self.assertEqual(self.api("sync", t, zone="Europe/Berlin", sw=3).status_code, 200)
            self.assertEqual(self.api("push-status", t).json()["today"][0]["status"], "delivered")
            self.assertEqual(self.run_at(t).call_count, 0)

    def test_restarts_and_outages_do_not_repeat_it(self):
        self.cards(10)
        self.assertEqual(self.run_at(XMAS).call_count, 1)
        for t in (berlin(2026, 12, 25, 7, 1), berlin(2026, 12, 25, 12), berlin(2026, 12, 25, 23, 59)):
            self.assertEqual(self.restart(t).call_count, 0, t)
        self.assertEqual(HolidayNotice.objects.get().status, "delivered")

    def test_another_card_on_the_day_stays_silent(self):
        self.cards(1)
        self.assertEqual(self.run_at(XMAS).call_count, 1)
        self.friend("Spät")
        self.assertEqual(self.run_at(berlin(2026, 12, 25, 10)).call_count, 0)
        # Neither does deleting all of them and starting over.
        Occasion.objects.all().delete()
        self.friend("Neu")
        self.assertEqual(self.run_at(berlin(2026, 12, 25, 11)).call_count, 0)
        self.assertEqual(self.run_at(berlin(2027, 12, 25, 7)).call_count, 1)

    def test_changed_settings_do_not_repeat_it(self):
        self.cards(2)
        self.assertEqual(self.run_at(XMAS).call_count, 1)
        for i, (hour, mode, zone) in enumerate(((9, "local", "Europe/Berlin"), (10, "recipient", "Europe/Berlin"),
                                                (11, "smart", "America/New_York"))):
            self.api("device", berlin(2026, 12, 25, 8, i), **self.settings(hour, zone, mode))
            self.device.refresh_from_db()
            self.set(keys={**self.device.keys, "sw": 3})
        self.assertEqual(self.total(berlin(2026, 12, 25, h) for h in range(9, 24)), 0)

    def test_switched_off_and_on_again_the_same_day(self):
        self.cards(3)
        self.assertEqual(self.run_at(XMAS).call_count, 1)
        t = berlin(2026, 12, 25, 9)
        self.api("disable", t)
        self.api("device", t, **self.settings(7), sw=3)
        self.device = Device.objects.get()
        self.assertEqual(self.run_at(berlin(2026, 12, 25, 9, 1)).call_count, 0)
        row = self.api("push-status", t).json()["today"][0]
        self.assertEqual((row["status"], row["holiday"], row["cards"]), ("passed", "christmas", 3))
        # Asked for on purpose it comes, once.
        self.assertEqual(self.api("push-reschedule", berlin(2026, 12, 25, 9, 2)).json()["planned"], 1)
        self.assertEqual(self.total(berlin(2026, 12, 25, 9, m) for m in (2, 3, 4)), 1)

    def test_a_device_signed_up_before_the_hour_is_reminded(self):
        self.cards(3)
        Device.objects.all().delete()
        self.api("device", berlin(2026, 12, 25, 6), **self.settings(7), sw=3)
        self.assertEqual(self.run_at(XMAS).call_count, 1)

    def test_asked_for_again_is_one_push_that_alerts(self):
        self.cards(10)
        self.run_at(XMAS)
        self.assertEqual(self.api("push-reschedule", berlin(2026, 12, 25, 9)).json()["planned"], 1)
        push = self.run_at(berlin(2026, 12, 25, 9))
        self.assertEqual([p["a"] for p in self.sent(push)], [1])
        self.assertEqual(self.run_at(berlin(2026, 12, 25, 9, 1)).call_count, 0)

    def test_failures_are_retried_for_the_group(self):
        self.cards(10)
        push = Mock(side_effect=failure(503))
        self.assertEqual(self.run_at(XMAS, push).call_count, 1)
        n = HolidayNotice.objects.get()
        self.assertEqual((n.status, n.attempts, n.error, n.retry_at), ("retry", 1, "503", berlin(2026, 12, 25, 7, 0, 30)))
        self.assertEqual(self.run_at(berlin(2026, 12, 25, 7, 0, 29)).call_count, 0)
        self.assertEqual(self.run_at(berlin(2026, 12, 25, 7, 0, 30)).call_count, 1)
        n.refresh_from_db()
        self.assertEqual((n.status, n.attempts), ("delivered", 2))

    def test_crash_while_sending_is_resumed_after_the_lease(self):
        self.cards(4)
        HolidayNotice.objects.create(device=self.device, holiday="christmas", year=2026, kind="holiday",
                                     due_at=XMAS, lease_until=berlin(2026, 12, 25, 7, 2))
        self.assertEqual(self.restart(berlin(2026, 12, 25, 7, 1)).call_count, 0)
        self.assertEqual(self.restart(berlin(2026, 12, 25, 7, 2)).call_count, 1)

    def test_caught_up_after_an_outage_and_kept_for_a_phone_that_is_off(self):
        self.cards(10)
        push = self.restart(berlin(2026, 12, 25, 21))
        self.assertEqual(push.call_count, 1)
        # Until the day is over the push service keeps it.
        self.assertEqual(push.call_args.kwargs["ttl"], 3 * 3600 + 60 - worker.TRANSIT)

    def test_a_day_that_was_missed_is_noted_once(self):
        self.cards(10)
        self.run_at(berlin(2026, 12, 24, 20))
        self.assertEqual(self.run_at(berlin(2026, 12, 27, 9)).call_count, 0)
        n = HolidayNotice.objects.get()
        self.assertEqual((n.status, n.error), ("expired", "outage"))
        missed = self.api("push-status", berlin(2026, 12, 27, 9)).json()["missed"]
        self.assertEqual([(m["holiday"], m["cards"], m["date"]) for m in missed], [("christmas", 10, "2026-12-25")])

    def test_receipt_confirms_the_group(self):
        self.cards(3)
        self.run_at(XMAS)
        n = HolidayNotice.objects.get()
        self.assertEqual(check_receipt(receipt(n)), n)
        self.assertEqual(self.client.post("/api/push-receipt", {"r": receipt(n)}, content_type="application/json",
                                          secure=True).status_code, 200)
        n.refresh_from_db()
        self.assertIsNotNone(n.received)

    def test_nothing_is_overdue_once_it_is_out(self):
        self.cards(10)
        self.assertEqual(healthcheck.overdue(berlin(2026, 12, 25, 8)), 1)
        self.run_at(berlin(2026, 12, 25, 8))
        self.assertEqual(healthcheck.overdue(berlin(2026, 12, 25, 9)), 0)

    def test_open_reminder_without_any_card_left_is_cleared(self):
        o, = self.cards(1)
        self.run_at(XMAS, Mock(side_effect=failure(503)))
        o.delete()
        self.assertEqual(self.run_at(berlin(2026, 12, 25, 7, 1)).call_count, 0)
        self.assertFalse(HolidayNotice.objects.exists())
        self.assertEqual(self.api("push-status", berlin(2026, 12, 25, 8)).json()["today"], [])


@patch.dict("os.environ", ENV)
class NotGroupedTests(HolidayBase):
    def test_christmas_and_a_birthday_are_two_reminders(self):
        self.cards(10)
        Person.objects.filter(pk=self.person.pk).update(day=25, month=12)
        sent = self.sent(self.run_at(XMAS))
        self.assertEqual(sorted("g" in p for p in sent), [False, True])
        self.assertEqual((Notice.objects.count(), HolidayNotice.objects.count()), (1, 1))

    def test_personal_occasions_stay_apart_even_with_the_same_label(self):
        for name in ("Anna", "Ben"):
            p = Person.objects.create(owner=self.user, name=name, day=25, month=12, zone="Europe/Berlin", theme="jade")
            for kind, label in (("custom", "Weihnachten"), ("wedding", "")):
                Occasion.objects.create(person=p, kind=kind, label=label, day=25, month=12)
        # Two birthdays and four occasions.
        self.assertEqual(self.run_at(XMAS).call_count, 6)
        self.assertFalse(HolidayNotice.objects.exists())

    def test_different_holidays_and_accounts_stay_apart(self):
        self.cards(2)
        self.cards(2, "holyeve")
        self.cards(2, "silvester")
        other = User.objects.create_user("other")
        device = self.add_device("other", user=other)
        device.keys["sw"] = 3
        device.save()
        Occasion.objects.create(account=other, own_zone="Europe/Berlin", recipient="Team", kind="christmas", day=25, month=12)
        got = [(c.kwargs["subscription_info"]["endpoint"].rsplit("/")[-1], p["w"], p["n"])
               for day in (24, 25, 31) for push in [self.run_at(berlin(2026, 12, day, 7))]
               for c, p in zip(push.call_args_list, self.sent(push))]
        self.assertEqual(got, [("a", "holyeve", 2), ("a", "christmas", 2), ("other", "christmas", 1), ("a", "silvester", 2)])

    def test_every_public_holiday_is_grouped(self):
        for kind in holidays.KINDS:
            Occasion.objects.all().delete()
            HolidayNotice.objects.all().delete()
            region = "de" if kind == "fathersday" else ""
            for i in range(3):
                self.friend(f"{kind} {i}", kind=kind, region=region)
            day = berlin(*{"newyear": (2027, 1, 1), "mothersday": (2027, 5, 9), "fathersday": (2027, 5, 6),
                             "valentine": (2027, 2, 14), "chunjie": (2027, 2, 5)}.get(
                kind, (2026, 12, {"holyeve": 24, "christmas": 25, "silvester": 31}.get(kind))), 7)
            self.assertEqual(self.run_at(day).call_count, 1, kind)

    def test_fathers_day_is_another_day_in_another_country(self):
        for region in ("de", "de", "at", "ch"):
            self.friend("Papa " + region, kind="fathersday", region=region)
        got = [self.sent(self.run_at(berlin(2027, *day, 7)))[0]["h"] for day in ((5, 6), (6, 6), (6, 13))]
        self.assertEqual(got, ["fathersday-de", "fathersday-ch", "fathersday-at"])

    def test_only_a_single_card_for_mothers_day_names_someone(self):
        self.set(keys={**self.device.keys, "showName": True})
        self.friend("Mama", kind="mothersday")
        self.assertEqual(self.sent(self.run_at(berlin(2027, 5, 9, 7)))[0]["name"], "Mama")
        HolidayNotice.objects.all().delete()
        self.friend("Oma", kind="mothersday")
        self.assertNotIn("name", self.sent(self.run_at(berlin(2027, 5, 9, 7)))[0])


@patch.dict("os.environ", ENV)
class ZoneTests(HolidayBase):
    """Recipients around the world: still one push, at a time that fits their cards."""

    def when(self, first=berlin(2026, 12, 23), hours=96):
        """All times at which something is sent, hour by hour."""
        from datetime import timedelta
        return [t for t in (first + timedelta(hours=h) for h in range(hours)) for _ in range(self.run_at(t).call_count)]

    def test_all_zones_and_modes_give_one_push(self):
        for mode in ("local", "recipient", "smart"):
            for hour in (0, 7, 13, 20, 23):
                for kind in ("holyeve", "christmas"):
                    Occasion.objects.all().delete()
                    HolidayNotice.objects.all().delete()
                    self.set(mode=mode, hour=hour)
                    for zone in ("Pacific/Kiritimati", "Asia/Tokyo", "Europe/Berlin", "America/New_York", "Pacific/Pago_Pago"):
                        self.friend(zone, zone, kind)
                    times = self.when()
                    self.assertEqual(len(times), 1, (mode, hour, kind, times))

    def test_own_hour_counts(self):
        self.set(hour=8)
        for zone in ("Asia/Tokyo", "Europe/Berlin", "America/New_York"):
            self.friend(zone, zone)
        self.assertEqual(self.when(), [berlin(2026, 12, 25, 8)])

    def test_waits_until_the_cards_can_be_opened(self):
        # At 20:00 on the 24th it is Christmas in Auckland only. A Christmas
        # card is open for two days, so the evening of the 25th suits everyone.
        self.set(hour=20)
        self.friend("Auckland", "Pacific/Auckland")
        self.friend("Berlin")
        self.assertEqual(self.when(), [berlin(2026, 12, 25, 20)])

    def test_never_too_late_for_a_card(self):
        # Christmas Eve is over in Auckland by noon here. Better early than never.
        self.set(hour=20)
        self.friend("Auckland", "Pacific/Auckland", "holyeve")
        self.friend("Berlin", kind="holyeve")
        self.assertEqual(self.when(berlin(2026, 12, 22)), [berlin(2026, 12, 23, 20)])

    def test_smart_mode_waits_for_the_first_card_only_if_none_is_open(self):
        self.set(mode="smart", hour=7)
        self.friend("Los Angeles", "America/Los_Angeles")
        self.assertEqual(self.when(), [berlin(2026, 12, 25, 17)])
        HolidayNotice.objects.all().delete()
        self.friend("Berlin")
        self.assertEqual(self.when(), [berlin(2026, 12, 25, 7)])

    def test_status_shows_what_the_worker_does(self):
        self.set(mode="smart", hour=7)
        self.friend("Los Angeles", "America/Los_Angeles")
        self.friend("Denver", "America/Denver")
        nxt = self.api("push-status", berlin(2026, 12, 24)).json()["next"]
        self.assertEqual((nxt["holiday"], nxt["cards"], nxt["kind"]), ("christmas", 2, "holiday"))
        self.assertEqual([t.isoformat() for t in self.when()], [nxt["at"]])


@patch.dict("os.environ", ENV)
class AdoptTests(HolidayBase):
    """The release before kept one row per card."""

    def old(self, o, status, year=2026, **fields):
        return OccasionNotice.objects.create(device=self.device, occasion=o, year=year, kind="local", status=status,
                                             due_at=XMAS, **fields)

    def test_sent_before_the_update_is_not_sent_again(self):
        first, second, third = self.cards(3)
        rows = [self.old(first, "delivered", delivered=XMAS), self.old(second, "retry", retry_at=XMAS),
                self.old(first, "delivered", year=2025, delivered=berlin(2025, 12, 25, 7))]
        self.assertEqual(self.restart(berlin(2026, 12, 25, 9)).call_count, 0)
        self.assertEqual(self.total([berlin(2026, 12, 25, 10)]), 0)
        self.assertEqual(sorted(HolidayNotice.objects.values_list("year", "status", "delivered")),
                         [(2025, "delivered", berlin(2025, 12, 25, 7)), (2026, "delivered", XMAS)])
        # The history stays, only the open row is closed.
        self.assertEqual(list(OccasionNotice.objects.order_by("pk").values_list("pk", "status")),
                         [(rows[0].pk, "delivered"), (rows[1].pk, "expired"), (rows[2].pk, "delivered")])

    def test_an_open_attempt_goes_on_for_the_group(self):
        for o in self.cards(3):
            self.old(o, "retry", retry_at=berlin(2026, 12, 25, 9), attempts=2)
        self.assertEqual(self.restart(berlin(2026, 12, 25, 8)).call_count, 0)
        self.assertEqual(self.run_at(berlin(2026, 12, 25, 9)).call_count, 1)
        self.assertEqual(HolidayNotice.objects.get().attempts, 3)

    def test_nothing_of_personal_occasions_is_touched(self):
        n = self.old(self.add("wedding", 25, 12), "retry", retry_at=berlin(2026, 12, 25, 9))
        self.restart(berlin(2026, 12, 25, 8))
        n.refresh_from_db()
        self.assertEqual((n.status, HolidayNotice.objects.count()), ("retry", 0))


@patch.dict("os.environ", ENV)
class ParallelTests(TransactionTestCase):
    def test_workers_at_the_same_moment_send_one_push(self):
        user = User.objects.create_user("owner")
        Device.objects.create(owner=user, endpoint="https://fcm.googleapis.com/a", zone="Europe/Berlin", hour=7,
                              mode="local", keys={"auth": "a", "p256dh": "b", "sw": 3})
        for i in range(10):
            Occasion.objects.create(account=user, own_zone="Europe/Berlin", recipient=f"Team {i}", kind="christmas",
                                    day=25, month=12)
        start, errors = threading.Barrier(4), []

        def run():
            try:
                start.wait(10)
                worker.tick(starting=True)
            except Exception as e:
                errors.append(e)
            finally:
                connection.close()

        with patch("worker.now", return_value=XMAS), patch("worker.webpush") as push:
            threads = [threading.Thread(target=run) for _ in range(4)]
            for t in threads:
                t.start()
            for t in threads:
                t.join(30)
        self.assertEqual((errors, push.call_count), ([], 1))


# The birthday tests themselves run in test_reliability.py.
for name in [n for n in dir(ReliabilityTests) if n.startswith("test_")]:
    setattr(HolidayBase, name, None)
