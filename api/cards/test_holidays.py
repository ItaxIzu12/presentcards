"""Christmas Eve and New Year's Eve: how long their cards and reminders count."""
import json
from datetime import datetime, timedelta
from types import SimpleNamespace
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.test import SimpleTestCase

import worker
from . import calendar, occasions, test_occasion_cards as cards
from .models import Occasion, OccasionNotice, Person
from .test_occasions import Base
from .test_reliability import ENV, berlin

# From the first to the last place on earth where a new year begins.
ZONES = ("Pacific/Kiritimati", "Asia/Tokyo", "Asia/Kathmandu", "Europe/Berlin", "America/New_York",
         "Pacific/Pago_Pago", "Etc/GMT+12")


def eve(zone="Europe/Berlin"):
    return cards.item("silvester", 31, 12, zone=zone)


class WindowTests(SimpleTestCase):
    def test_each_holiday_has_its_own_window_in_every_zone(self):
        for zone in ZONES:
            place = ZoneInfo(zone)
            for o, start, end in (
                    (cards.item("holyeve", 24, 12, zone=zone), (2026, 12, 24), (2026, 12, 25, 0, 1)),
                    (cards.item("christmas", 24, 12, zone=zone), (2026, 12, 24), (2026, 12, 27, 0, 1)),
                    (eve(zone), (2026, 12, 31), (2027, 1, 1, 1)),
                    (cards.item("newyear", 1, 1, zone=zone), (2027, 1, 1), (2027, 1, 7, 0, 1))):
                start, end = datetime(*start, tzinfo=place), datetime(*end, tzinfo=place)
                self.assertEqual(calendar.card_window(o, start.year), (start, end), (zone, o.kind))
                year = start.year
                self.assertEqual(calendar.occurrence(o, start), (year, start, end))
                self.assertEqual(calendar.occurrence(o, end - timedelta(seconds=1)), (year, start, end))
                self.assertEqual(calendar.occurrence(o, end)[0], year + 1)

    def test_new_years_eve_lasts_25_hours(self):
        for zone in ZONES:
            start, end = calendar.card_window(eve(zone), 2027)
            self.assertEqual(end.timestamp() - start.timestamp(), 25 * 3600, zone)

    def test_only_new_years_eve_has_the_extra_hour(self):
        for kind in occasions.KINDS:
            o = cards.item(kind, 31, 12)
            start, end = calendar.window(o, 2027)
            self.assertEqual(end - start, timedelta(hours=25) if kind == "silvester" else
                             timedelta(days=1, minutes=1), kind)
        born = SimpleNamespace(day=31, month=12, zone="Europe/Berlin")
        self.assertEqual(calendar.card_window(born, 2026), (berlin(2026, 12, 31), berlin(2027, 1, 1, 0, 1)))

    def test_kinds_fit_into_the_push_topic(self):
        topics = {worker.topic(SimpleNamespace(year=2027, kind=mode), Occasion(kind=kind))
                  for kind in occasions.SHARED for mode in ("local", "recipient")}
        self.assertEqual(len(topics), 2 * len(occasions.SHARED))
        self.assertTrue(all(name.endswith(("2027local", "2027recipient")) for name in topics), topics)


@patch.dict("os.environ", ENV)
class HolidayCardTests(cards.CardTests):
    def test_new_years_eve_card_ends_at_one(self):
        o = self.only(self.save(berlin(2026, 12, 1), kind="silvester", message="Guten Rutsch"))
        self.assertEqual((o["day"], o["month"], o["year"], o["theme"]), (31, 12, 2026, "sparkler"))
        self.assertEqual((o["start"], o["expires"]), ("2026-12-31T00:00:00+01:00", "2027-01-01T01:00:00+01:00"))
        for t, status in ((berlin(2026, 12, 30, 23, 59, 59), 404), (berlin(2026, 12, 31), 200),
                          (berlin(2027, 1, 1), 200), (berlin(2027, 1, 1, 0, 1), 200),
                          (berlin(2027, 1, 1, 0, 59, 59), 200), (berlin(2027, 1, 1, 1), 404)):
            self.assertEqual(self.open(t, o["link"]).status_code, status, t)
        card = self.open(berlin(2027, 1, 1, 0, 59, 59), o["link"]).json()
        self.assertEqual((card["message"], card["expires"]), ("Guten Rutsch", "2027-01-01T01:00:00+01:00"))

    def test_christmas_eve_card_ends_with_the_day(self):
        eve_card = self.only(self.save(berlin(2026, 12, 1), kind="holyeve"))
        christmas = self.only(self.save(berlin(2026, 12, 1), kind="christmas"))
        for t, statuses in ((berlin(2026, 12, 23, 23, 59, 59), (404, 404)), (berlin(2026, 12, 24), (200, 200)),
                            (berlin(2026, 12, 25, 0, 0, 59), (200, 200)), (berlin(2026, 12, 25, 0, 1), (404, 200)),
                            (berlin(2026, 12, 27, 0, 0, 59), (404, 200)), (berlin(2026, 12, 27, 0, 1), (404, 404))):
            self.assertEqual(tuple(self.open(t, o["link"]).status_code for o in (eve_card, christmas)), statuses, t)

    def test_the_recipients_time_zone_counts(self):
        for zone in ("Pacific/Kiritimati", "Etc/GMT+12"):
            Occasion.objects.all().delete()
            Person.objects.filter(pk=self.person.pk).update(zone=zone)
            o = self.only(self.save(berlin(2026, 12, 1), kind="silvester"))
            place = ZoneInfo(zone)
            for t, status in ((datetime(2026, 12, 30, 23, 59, 59, tzinfo=place), 404),
                              (datetime(2026, 12, 31, tzinfo=place), 200),
                              (datetime(2027, 1, 1, 0, 59, 59, tzinfo=place), 200),
                              (datetime(2027, 1, 1, 1, tzinfo=place), 404)):
                self.assertEqual(self.open(t, o["link"]).status_code, status, (zone, t))

    def test_text_leaves_with_the_card_not_at_midnight(self):
        o = self.only(self.save(berlin(2026, 12, 31, 9), kind="silvester", headline="Rutsch", message="Gut"))
        self.run_at(berlin(2027, 1, 1, 0, 59, 59))
        self.assertEqual(Occasion.objects.get(pk=o["id"]).message, "Gut")
        self.run_at(berlin(2027, 1, 1, 1))
        row = Occasion.objects.get(pk=o["id"])
        self.assertEqual((row.headline, row.message, row.message_until), ("", "", None))

    def test_editing_in_the_first_hour_still_means_the_old_year(self):
        o = self.only(self.save(berlin(2026, 12, 31, 9), kind="silvester"))
        t = berlin(2027, 1, 1, 0, 30)
        same = self.only(self.save(t, id=o["id"], kind="silvester", occurrence=2026, message="Prosit"))
        self.assertEqual((same["year"], same["link"], same["message"]), (2026, o["link"], "Prosit"))
        late = self.save(berlin(2027, 1, 1, 1), id=o["id"], kind="silvester", occurrence=2026, message="Alt")
        self.assertEqual(late.status_code, 409)
        self.assertEqual(self.only(self.save(berlin(2027, 1, 1, 1), id=o["id"], kind="silvester"))["year"], 2027)

    def test_new_year_and_new_years_eve_do_not_share_designs(self):
        designs = {kind: set(occasions.KINDS[kind][1]) for kind in occasions.FIXED}
        self.assertEqual(sum(map(len, designs.values())), len(set().union(*designs.values())))

    def test_a_design_is_always_stored(self):
        # A previous release has no default design for these kinds.
        for kind in ("holyeve", "silvester"):
            o = self.only(self.save(berlin(2026, 12, 1), kind=kind))
            self.assertEqual(Occasion.objects.get(pk=o["id"]).theme, occasions.KINDS[kind][1][0])


# The inherited card tests themselves run in test_occasion_cards.py.
for name in [n for n in dir(cards.CardTests) if n.startswith("test_") and n in cards.CardTests.__dict__]:
    setattr(HolidayCardTests, name, None)


@patch.dict("os.environ", ENV)
class HolidayPushTests(Base):
    def setUp(self):
        super().setUp()
        Occasion.objects.all().delete()

    def test_reminded_once_and_never_at_midnight(self):
        self.add("silvester", 31, 12)
        self.assertFalse(self.run_at(berlin(2026, 12, 31, 6, 59)).called)
        push = self.run_at(berlin(2026, 12, 31, 7))
        sent = self.sent(push)[0]
        self.assertEqual((sent["w"], sent["g"], sent["y"]), ("silvester", 1, 2026))
        self.assertEqual(sent["x"], int(berlin(2027, 1, 1, 1).timestamp()))
        self.assertEqual(push.call_args.kwargs["ttl"], 18 * 3600 - worker.TRANSIT)
        t = berlin(2026, 12, 31, 7, 30)
        while t < berlin(2027, 1, 2):
            self.assertFalse(self.run_at(t).called, t)
            t += timedelta(minutes=30)
        self.assertEqual(OccasionNotice.objects.count(), 1)

    def test_caught_up_until_one(self):
        for t, count in ((berlin(2027, 1, 1, 0, 59), 1), (berlin(2027, 1, 1, 1), 0)):
            Occasion.objects.all().delete()
            self.add("silvester", 31, 12)
            push = self.run_at(t)
            self.assertEqual(push.call_count, count, t)
            if count:
                self.assertEqual(push.call_args.kwargs["ttl"], 60 - worker.TRANSIT)

    def test_open_reminder_is_given_up_at_one(self):
        o = self.add("silvester", 31, 12)
        OccasionNotice.objects.create(device=self.device, occasion=o, year=2026, kind="local", status="retry",
                                      due_at=berlin(2026, 12, 31, 7), retry_at=berlin(2027, 1, 1, 3), attempts=2)
        self.run_at(berlin(2027, 1, 1, 0, 59))
        self.assertEqual(OccasionNotice.objects.get().status, "retry")
        self.assertFalse(self.run_at(berlin(2027, 1, 1, 1)).called)
        self.assertEqual(OccasionNotice.objects.get().status, "expired")

    def test_no_reminder_is_planned_for_after_midnight(self):
        # Whatever the hour, mode and zones: due on New Year's Eve itself.
        for zone in (*ZONES, "Asia/Kolkata", "Asia/Shanghai"):
            o = eve(zone)
            start = datetime(2026, 12, 31, tzinfo=ZoneInfo(zone))
            midnight = start + timedelta(days=1)
            for mode in ("local", "recipient", "smart"):
                for hour in range(24):
                    d = SimpleNamespace(zone="Europe/Berlin", mode=mode, hour=hour, keys={"sw": 3})
                    p = Occasion(kind="silvester", day=31, month=12, person=Person(zone=zone))
                    due = [row for row in worker.planned(d, p, start) if row[0] == 2026]
                    self.assertTrue(due, (zone, mode, hour))
                    for _, _, at, end, _ in due:
                        self.assertLess(at, midnight, (zone, mode, hour))
                        self.assertEqual(end, calendar.window(o, 2026)[1])

    def test_far_time_zones_are_not_missed(self):
        for zone in ("Pacific/Kiritimati", "Etc/GMT+12"):
            Occasion.objects.all().delete()
            Person.objects.filter(pk=self.person.pk).update(zone=zone)
            self.add("silvester", 31, 12)
            last = datetime(2027, 1, 1, 0, 59, tzinfo=ZoneInfo(zone))
            self.assertEqual(self.run_at(last).call_count, 1, zone)

    def test_christmas_eve_and_christmas_are_two_notifications(self):
        self.add("holyeve", 24, 12)
        self.add("christmas", 24, 12)
        push = self.run_at(berlin(2026, 12, 24, 7))
        self.assertEqual({p["w"] for p in self.sent(push)}, {"holyeve", "christmas"})
        self.assertEqual({p["x"] for p in self.sent(push)}, {int(berlin(2026, 12, 25, 0, 1).timestamp())})
        self.assertEqual({c.kwargs["headers"]["Topic"] for c in push.call_args_list},
                         {"sealdaygholyeve2026local", "sealdaygchristmas2026local"})

    def test_new_years_eve_and_new_year_are_two_days(self):
        self.device.keys["showName"] = True
        self.device.save()
        self.add("silvester", 31, 12)
        self.add("newyear", 1, 1)
        first, second = (self.sent(self.run_at(t)) for t in (berlin(2026, 12, 31, 7), berlin(2027, 1, 1, 7)))
        self.assertEqual([[p["w"] for p in first], [p["w"] for p in second]], [["silvester"], ["newyear"]])
        self.assertNotIn("Lena", json.dumps(first + second))
