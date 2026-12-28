"""Valentine's Day, Chinese New Year and the choice of holidays. Push is simulated."""
import json
from datetime import datetime, timedelta
from types import SimpleNamespace
from unittest.mock import patch
from zoneinfo import ZoneInfo, available_timezones

from django.contrib.auth.models import User
from django.test import SimpleTestCase

import worker
from . import calendar, celebrations, holidays, lunar, occasions, relations, traditions
from .models import HiddenHoliday, HolidayNotice, Occasion, Person
from .test_holiday_reminders import HolidayBase
from .test_occasion_cards import CardTests
from .test_own_account import post
from .test_reliability import ENV, ReliabilityTests, berlin


def item(kind, zone="Europe/Berlin", **fields):
    return SimpleNamespace(**{**dict(kind=kind, zone=zone, day=1, month=1, year=None, region=""), **fields})


class RegistryTests(SimpleTestCase):
    def test_every_entry_is_complete(self):
        known = {"category", "dates", "day", "designs", "regions", "languages", "open", "eve", "grace", "labelled",
                 "single", "retired"}
        for kind, entry in celebrations.CELEBRATIONS.items():
            self.assertRegex(kind, r"^[a-z]{1,12}$")
            self.assertLessEqual(set(entry), known, kind)
            self.assertIn(entry["category"], ("love", "holidays", "family", "culture", "personal"), kind)
            self.assertEqual("day" in entry, entry["dates"] == "fixed", kind)
            self.assertEqual(kind in calendar.MOVABLE, entry["dates"] == "movable", kind)
            self.assertEqual(kind in lunar.TABLES, entry["dates"] == "lunar", kind)
            self.assertTrue(entry["designs"], kind)
            for region in entry.get("regions", ("",)):
                self.assertLessEqual(len(holidays.key_of(item(kind, region=region))), 16)
            self.assertLessEqual(set(celebrations.languages(kind)), set(relations.LANGUAGES), kind)

    def test_nothing_unfinished_is_offered(self):
        for kind in ("easter", "tet", "seollal", "diwali", "eidfitr", "graduation"):
            self.assertNotIn(kind, celebrations.CELEBRATIONS)
        self.assertEqual(traditions.CHOICE, ("valentine", "holyeve", "christmas", "silvester", "mothersday",
                                             "fathersday", "chunjie"))


class WindowTests(SimpleTestCase):
    def test_in_every_time_zone(self):
        for zone in available_timezones():
            place = ZoneInfo(zone)
            for kind, first, last in (("valentine", (2027, 2, 14), (2027, 2, 15, 0, 1)),
                                      ("chunjie", (2027, 2, 5), (2027, 2, 9, 0, 1)),
                                      ("chunjie", (2028, 1, 25), (2028, 1, 29, 0, 1))):
                start, end = (datetime(*moment, tzinfo=place) for moment in (first, last))
                o, year = item(kind, zone), first[0]
                self.assertEqual(calendar.card_window(o, year), (start, end), (zone, kind))
                self.assertEqual(calendar.occurrence(o, start), (year, start, end), (zone, kind))
                self.assertEqual(calendar.occurrence(o, end)[0], year + 1, (zone, kind))

    def test_after_the_table_there_is_nothing(self):
        o = item("chunjie")
        last = calendar.card_window(o, 2060)[1]
        self.assertEqual(calendar.occurrence(o, last - timedelta(seconds=1))[0], 2060)
        self.assertIsNone(calendar.occurrence(o, last))
        self.assertFalse(calendar.happens(o, 2061) or calendar.happens(o, 2025))
        self.assertEqual(holidays.near(berlin(2061, 1, 20), berlin(2061, 1, 25)), [])
        self.assertNotIn("chunjie", {h["kind"] for h in occasions.holidays(berlin(2060, 6, 1))})


@patch.dict("os.environ", ENV)
class NewCardTests(CardTests):
    def test_valentines_day(self):
        o = self.only(self.save(berlin(2027, 1, 5), kind="valentine", message="Bis heute Abend"))
        self.assertEqual((o["day"], o["month"], o["on"], o["theme"]), (14, 2, "2027-02-14", "redthread"))
        self.assertEqual((o["start"], o["expires"]), ("2027-02-14T00:00:00+01:00", "2027-02-15T00:01:00+01:00"))
        for t, status in ((berlin(2027, 2, 13, 23, 59, 59), 404), (berlin(2027, 2, 14), 200),
                          (berlin(2027, 2, 15, 0, 0, 59), 200), (berlin(2027, 2, 15, 0, 1), 404)):
            self.assertEqual(self.open(t, o["link"]).status_code, status, t)
        self.assertNotIn("animal", self.open(berlin(2027, 2, 14), o["link"]).json())

    def test_chinese_new_year(self):
        o = self.only(self.save(berlin(2026, 12, 26), kind="chunjie", language="zh", message="新年快乐"))
        self.assertEqual((o["day"], o["month"], o["on"], o["animal"]), (6, 2, "2027-02-06", "goat"))
        self.assertEqual((o["start"], o["expires"]), ("2027-02-05T00:00:00+01:00", "2027-02-09T00:01:00+01:00"))
        for t, status in ((berlin(2027, 2, 4, 23, 59, 59), 404), (berlin(2027, 2, 5), 200),
                          (berlin(2027, 2, 9, 0, 0, 59), 200), (berlin(2027, 2, 9, 0, 1), 404)):
            self.assertEqual(self.open(t, o["link"]).status_code, status, t)
        card = self.open(berlin(2027, 2, 6), o["link"]).json()
        self.assertEqual((card["language"], card["message"], card["animal"]), ("zh", "新年快乐", "goat"))

    def test_without_a_verified_date_there_is_no_card(self):
        self.assertEqual(self.save(berlin(2060, 6, 1), kind="chunjie").status_code, 400)
        self.assertFalse(Occasion.objects.filter(kind="chunjie").exists())
        # One that was made in time stays readable for its owner and has no link.
        self.save(berlin(2059, 6, 1), kind="chunjie", message="Hallo")
        with patch("cards.views.now", return_value=berlin(2060, 6, 1)), patch(
                "cards.occasions.now", return_value=berlin(2060, 6, 1)):
            state = self.client.get("/api/state", secure=True)
        o, = [o for o in state.json()["people"][0]["occasions"] if o["kind"] == "chunjie"]
        self.assertEqual((o["past"], o["link"], o["on"]), (True, "", "2060-02-02"))

    def test_chinese_only_where_there_are_texts(self):
        t = berlin(2027, 1, 5)
        for kind in ("christmas", "valentine"):
            self.assertEqual(self.save(t, kind=kind, language="zh").status_code, 400, kind)
        o = self.only(self.save(t, kind="chunjie", language="zh"))
        # Another kind without that language, from an app that does not send one.
        o = self.only(self.save(t, id=o["id"], kind="christmas"))
        self.assertEqual(o["language"], "de")

    def test_the_previous_release_finds_a_design_and_a_date(self):
        for kind, design, day in (("valentine", "redthread", (14, 2)), ("chunjie", "redlantern", (6, 2))):
            Occasion.objects.all().delete()
            self.save(berlin(2027, 1, 5), kind=kind)
            o = Occasion.objects.get()
            self.assertEqual((o.theme, (o.day, o.month)), (design, day))


@patch.dict("os.environ", ENV)
class NewReminderTests(HolidayBase):
    def test_ten_cards_one_push(self):
        for kind, day, title in (("valentine", (2027, 2, 14), "valentine"), ("chunjie", (2027, 2, 5), "chunjie")):
            Occasion.objects.all().delete()
            self.cards(10, kind)
            push = self.run_at(berlin(*day, 7))
            self.assertEqual([(p["w"], p["g"], p["n"]) for p in self.sent(push)], [(title, 1, 10)])
            start = berlin(*day, 8)
            self.assertEqual(self.total(start + timedelta(hours=h) for h in range(120)), 0, kind)

    def test_a_lone_card_is_named_only_if_the_device_shows_names(self):
        self.friend("Mia", kind="valentine")
        self.assertNotIn("Mia", json.dumps(self.sent(self.run_at(berlin(2027, 2, 14, 7)))))
        HolidayNotice.objects.all().delete()
        self.set(keys={**self.device.keys, "showName": True})
        self.assertEqual(self.sent(self.run_at(berlin(2027, 2, 14, 7)))[0]["name"], "Mia")

    def test_no_reminder_without_a_verified_date(self):
        self.friend("Mei", kind="chunjie")
        for day in range(15, 40):
            t = berlin(2061, 1, 15, 7) + timedelta(days=day - 15)
            self.assertEqual(self.run_at(t).call_count, 0, t)
        self.assertNotIn("holiday", self.api("push-status", berlin(2061, 1, 20)).json()["next"])

    def test_one_push_around_the_world(self):
        for mode in ("local", "recipient", "smart"):
            HolidayNotice.objects.all().delete()
            Occasion.objects.all().delete()
            self.set(mode=mode, hour=20)
            for zone in ("Pacific/Kiritimati", "Asia/Shanghai", "Asia/Kathmandu", "Europe/Berlin", "Pacific/Pago_Pago"):
                self.friend(zone, zone, "chunjie")
            first = berlin(2027, 2, 3)
            self.assertEqual(self.total(first + timedelta(hours=h) for h in range(24 * 7)), 1, mode)


@patch.dict("os.environ", ENV)
class TraditionTests(HolidayBase):
    def choose(self, kind, on):
        return post(self.client, "/api/traditions", kind=kind, on=on)

    def test_switching_off_and_on(self):
        self.assertEqual(self.client.get("/api/state", secure=True).json()["hiddenHolidays"], [])
        self.assertEqual(self.choose("christmas", False).json()["hiddenHolidays"], ["christmas"])
        self.assertEqual(self.choose("chunjie", False).json()["hiddenHolidays"], ["christmas", "chunjie"])
        self.assertEqual(self.choose("christmas", False).status_code, 200)
        self.assertEqual(self.choose("christmas", True).json()["hiddenHolidays"], ["chunjie"])
        self.assertEqual(self.client.get("/api/account/export", secure=True).json()["hiddenHolidays"], ["chunjie"])

    def test_wrong_input_changes_nothing(self):
        for data in ({"kind": "wedding", "on": False}, {"kind": "newyear", "on": False}, {"kind": "tet", "on": True},
                     {"kind": "christmas"}, {"kind": "christmas", "on": 0}, {"kind": ["christmas"], "on": False},
                     {"kind": "christmas", "on": False, "owner": 1}):
            self.assertEqual(post(self.client, "/api/traditions", **data).status_code, 400, data)
        self.assertFalse(HiddenHoliday.objects.exists())

    def test_cards_and_reminders_stay(self):
        o = self.friend("Mei", kind="chunjie")
        Occasion.objects.filter(pk=o.pk).update(message="Bis bald", message_until=berlin(2027, 2, 9))
        with patch("cards.views.now", return_value=berlin(2027, 2, 1)), patch(
                "cards.occasions.now", return_value=berlin(2027, 2, 1)):
            state = self.choose("chunjie", False).json()
        card = next(c for p in state["people"] for c in p["occasions"])
        self.assertEqual((card["message"], bool(card["link"])), ("Bis bald", True))
        self.assertEqual(self.run_at(berlin(2027, 2, 5, 7)).call_count, 1)

    def test_switching_on_creates_nothing(self):
        self.choose("chunjie", False)
        self.choose("chunjie", True)
        self.assertFalse(Occasion.objects.exists())

    def test_nothing_is_guessed(self):
        # Name, zone and language say nothing about what someone celebrates.
        Person.objects.create(owner=self.user, name="王美", day=1, month=8, zone="Asia/Shanghai", theme="jade")
        plain = User.objects.create_user("plain")
        self.assertEqual(traditions.hidden(self.user), traditions.hidden(plain))
        self.assertFalse(Occasion.objects.filter(kind="chunjie").exists())

    def test_the_state_notices_the_choice(self):
        first = self.client.get("/api/state", secure=True)
        self.choose("valentine", False)
        again = self.client.get("/api/state", secure=True, headers={"If-None-Match": first["ETag"]})
        self.assertEqual((again.status_code, again.json()["hiddenHolidays"]), (200, ["valentine"]))


# The inherited tests run in their own files.
for base, case in ((CardTests, NewCardTests), (ReliabilityTests, NewReminderTests)):
    for name in [n for n in dir(base) if n.startswith("test_") and n not in case.__dict__]:
        setattr(case, name, None)
