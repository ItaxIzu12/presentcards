"""How occasions repeat: rules, pauses of several years, limits of a day, doubles and the preview of dates."""
import calendar as months
from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch
from zoneinfo import ZoneInfo, available_timezones

from django.db import connection
from django.test import SimpleTestCase

from . import calendar
from .models import HolidayNotice, LeadNotice, Occasion, OccasionLead, OccasionNotice, Person
from .reminders import day_key
from .test_holiday_reminders import HolidayBase
from .test_occasion_cards import CardTests
from .test_own_account import post
from .test_reliability import ENV, berlin

SECOND = timedelta(seconds=1)
ZONES = ("Pacific/Kiritimati", "Asia/Tokyo", "Asia/Kathmandu", "Europe/Berlin", "America/St_Johns", "Pacific/Pago_Pago")


def item(rule="", month=1, day=1, zone="Europe/Berlin", every=1, since=None, year=None):
    return SimpleNamespace(kind="custom", region="", rule=rule, month=month, day=day, zone=zone,
                           every=every, since=since, year=year)


class RuleTests(SimpleTestCase):
    def test_published_dates(self):
        for rule, month, *days in (
                ("4-thu", 11, "2026-11-26", "2027-11-25"),  # Thanksgiving in the United States
                ("last-mon", 5, "2026-05-25", "2027-05-31"),  # Memorial Day
                ("2-sun", 5, "2026-05-10", "2027-05-09"),  # Mother's Day
                ("last-tue", 2, "2027-02-23", "2028-02-29"),
                ("last-thu", 12, "2026-12-31", "2027-12-30"),
                ("easter-48", 1, "2026-02-16", "2027-02-08"),  # Rose Monday
                ("easter-2", 1, "2026-04-03", "2027-03-26"),
                ("easter+0", 1, "2026-04-05", "2027-03-28", "2038-04-25"),
                ("easter+49", 1, "2026-05-24", "2027-05-16"),
                ("easter+60", 1, "2026-06-04", "2027-05-27")):  # Corpus Christi
            for day in map(date.fromisoformat, days):
                self.assertEqual(calendar.day_in(item(rule, month), day.year), day, rule)

    def test_every_weekday_of_every_month(self):
        """Against the calendar pages of Python's own library."""
        for y in range(2026, 2061):
            for month in range(1, 13):
                pages = months.monthcalendar(y, month)
                for i, name in enumerate(calendar.WEEKDAYS):
                    column = [week[i] for week in pages if week[i]]
                    for number, day in (("1", column[0]), ("2", column[1]), ("3", column[2]), ("4", column[3]),
                                        ("last", column[-1])):
                        self.assertEqual(calendar.day_in(item(f"{number}-{name}", month), y), date(y, month, day))

    def test_easter_never_leaves_its_year(self):
        for y in range(2000, 2300):
            for offset in (calendar.EASTER_SPAN[0], calendar.EASTER_SPAN[-1]):
                self.assertEqual(calendar.day_in(item(f"easter{offset:+}"), y).year, y)

    def test_only_these_rules(self):
        for rule in ("1-mon", "4-sun", "last-fri", "easter+0", "easter-48", "easter+60"):
            self.assertTrue(calendar.valid_rule(rule), rule)
        for rule in ("5-mon", "0-mon", "1-Mon", "1-monday", "easter", "easter-0", "easter+05", "easter-49", "easter+61",
                     "easter+100", "1-mon ", "1-mon\n", " 1-mon", "x", "last"):
            self.assertFalse(calendar.valid_rule(rule), rule)

    def test_every_few_years(self):
        o = item(day=12, month=6, every=5, since=2027)
        self.assertEqual([y for y in range(2020, 2045) if calendar.happens(o, y)], [2027, 2032, 2037, 2042])
        for t, year in ((berlin(2026, 1, 1), 2027), (berlin(2027, 6, 13), 2027), (berlin(2027, 6, 13, 0, 1), 2032),
                        (berlin(2031, 12, 31), 2032), (berlin(2032, 6, 13, 0, 1), 2037)):
            self.assertEqual(calendar.occurrence(o, t)[0], year, t)
        # Far ahead, and the longest pause.
        self.assertEqual(calendar.occurrence(item(every=25, since=2050), berlin(2026, 5, 1))[0], 2050)
        self.assertEqual(calendar.occurrence(item(every=25, since=2026), berlin(2026, 5, 1))[0], 2051)

    def test_leap_day(self):
        t, seen = berlin(2026, 12, 1), []
        for _ in range(4):
            year, start, t = calendar.occurrence(item(day=29, month=2), t)
            seen.append(start.date())
        self.assertEqual(seen, [date(2027, 2, 28), date(2028, 2, 29), date(2029, 2, 28), date(2030, 2, 28)])
        # Who wants the real one only asks for every fourth year.
        o, t, seen = item(day=29, month=2, every=4, since=2028), berlin(2026, 12, 1), []
        for _ in range(3):
            year, start, t = calendar.occurrence(o, t)
            seen.append(start.date())
        self.assertEqual(seen, [date(2028, 2, 29), date(2032, 2, 29), date(2036, 2, 29)])

    def test_first_and_last_moment_everywhere(self):
        for zone in ZONES:
            for o in (item("3-sat", 7, zone=zone), item("last-thu", 12, zone=zone), item("easter+0", zone=zone),
                      item(day=1, month=1, zone=zone), item(day=31, month=12, zone=zone),
                      item(day=29, month=2, zone=zone), item("1-fri", 1, zone=zone, every=2, since=2027)):
                year, start, end = calendar.occurrence(o, datetime(2026, 7, 20, tzinfo=timezone.utc))
                self.assertEqual((start.hour, start.minute, start.date()), (0, 0, calendar.day_in(o, year)))
                self.assertEqual((end.hour, end.minute, end.date()), (0, 1, start.date() + timedelta(days=1)))
                for t in (start - SECOND, start, end - SECOND):
                    self.assertEqual(calendar.occurrence(o, t)[0], year, (zone, o))
                self.assertEqual(calendar.occurrence(o, end)[0], year + o.every, (zone, o))

    def test_a_day_begins_with_its_first_moment(self):
        """Also where the clocks change at midnight, so that 00:00 does not exist or comes twice."""
        for zone in sorted(available_timezones() - {"localtime", "Factory", "posixrules"}):
            local = ZoneInfo(zone)
            day = date(2027, 1, 1)
            for _ in range(365):
                start = calendar.window(SimpleNamespace(day=day.day, month=day.month, zone=zone), 2027)[0]
                moment = start.astimezone(timezone.utc)
                self.assertEqual(moment.astimezone(local).date(), day, zone)
                self.assertLess((moment - SECOND).astimezone(local).date(), day, zone)
                day += timedelta(days=1)


# Only what is new here. The tests of the class it borrows from run on their own.
class Cards(CardTests):
    pass


for name in [n for n in dir(CardTests) if n.startswith("test_")]:
    setattr(Cards, name, None)


@patch.dict("os.environ", ENV)
class RepeatApiTests(Cards):
    def custom(self, t, **data):
        return self.save(t, **{"kind": "custom", "label": "Treffen", **data})

    def test_a_weekday_moves_and_its_card_with_it(self):
        o = self.only(self.custom(berlin(2027, 1, 5), rule="3-sat", month=7, message="Bis Samstag"))
        self.assertEqual((o["on"], o["rule"], o["every"], o["once"], o["day"], o["month"]),
                         ("2027-07-17", "3-sat", 1, False, 17, 7))
        for t, status in ((berlin(2027, 7, 16, 23, 59, 59), 404), (berlin(2027, 7, 17), 200),
                          (berlin(2027, 7, 18, 0, 0, 59), 200), (berlin(2027, 7, 18, 0, 1), 404)):
            self.assertEqual(self.open(t, o["link"]).status_code, status, t)
        self.at(berlin(2028, 1, 5))
        later, = [x for x in self.client.get("/api/state", secure=True).json()["people"][0]["occasions"]
                  if x["kind"] == "custom"]
        self.assertEqual((later["on"], later["message"]), ("2028-07-15", ""))
        self.assertNotEqual(later["link"], o["link"])
        # Nothing on the card tells how it repeats.
        card = self.open(berlin(2027, 7, 17), o["link"]).json()
        self.assertFalse({"rule", "every", "since", "label"} & set(card))

    def test_editing_text_a_year_later_keeps_the_link(self):
        """Regression: a movable day looked like another day once its date had changed."""
        for data in (dict(kind="mothersday"), dict(kind="fathersday", region="de"), dict(kind="chunjie"),
                     dict(kind="custom", label="Treffen", rule="3-sat", month=7),
                     dict(kind="custom", label="Ostern", rule="easter+0")):
            Occasion.objects.exclude(pk=self.occasion.pk).delete()
            first = self.only(self.save(berlin(2027, 1, 5), **data))
            self.at(berlin(2028, 1, 5))
            state = self.client.get("/api/state", secure=True).json()
            shared, = [o for o in state["people"][0]["occasions"] if o["id"] == first["id"]]
            again = self.only(self.save(berlin(2028, 1, 6), id=first["id"], message="Neu", **data))
            self.assertEqual(again["link"], shared["link"], data)

    def test_every_five_years(self):
        o = self.only(self.save(berlin(2027, 1, 5), kind="wedding", day=3, month=9, every=5, since=2030))
        self.assertEqual((o["on"], o["every"], o["year"]), ("2030-09-03", 5, 2030))
        again = self.only(self.save(berlin(2027, 1, 6), id=o["id"], kind="wedding", day=3, month=9, every=5, since=2030,
                                    message="Hallo"))
        self.assertEqual(again["link"], o["link"])
        # Every year from now on: another card, so another link.
        yearly = self.only(self.save(berlin(2027, 1, 6), id=o["id"], kind="wedding", day=3, month=9, rule="", every=1))
        self.assertEqual((yearly["year"], yearly["every"]), (2027, 1))
        self.assertIsNone(Occasion.objects.get(pk=o["id"]).since)
        # The first year has to be one that is still to come.
        self.assertEqual(self.save(berlin(2027, 10, 1), kind="wedding", day=4, month=9, every=5, since=2027).status_code, 400)

    def test_refused(self):
        t = berlin(2027, 1, 5)
        for wrong in (dict(rule="5-sat", month=7), dict(rule="3-sat"), dict(rule="3-sat", month=13), dict(rule=3, month=7),
                      dict(rule=None, day=1, month=7), dict(rule="3-sat", month=7, year=2027),
                      dict(day=1, month=7, every=0, since=2027), dict(day=1, month=7, every=26, since=2027),
                      dict(day=1, month=7, every=2), dict(day=1, month=7, every="2", since=2027),
                      dict(day=1, month=7, every=True), dict(day=1, month=7, since=2027),
                      dict(day=1, month=7, every=2, since=1999), dict(day=1, month=7, every=2, since=2027, year=2027),
                      dict(kind="wedding", label="", rule="3-sat", month=7),
                      dict(kind="christmas", label="", every=2, since=2027),
                      dict(kind="milestone", day=1, month=7, year=2027, every=2, since=2027)):
            self.assertEqual(self.custom(t, **wrong).status_code, 400, wrong)
        self.assertEqual(Occasion.objects.count(), 1)

    def test_an_app_from_before_keeps_the_rule(self):
        o = self.only(self.custom(berlin(2027, 1, 5), rule="last-fri", month=11, every=2, since=2028))
        same = self.only(self.custom(berlin(2027, 1, 6), id=o["id"], day=o["day"], month=o["month"], message="Neu"))
        self.assertEqual((same["rule"], same["every"], same["on"], same["link"]),
                         ("last-fri", 2, "2028-11-24", o["link"]))
        once = self.only(self.custom(berlin(2027, 1, 6), id=o["id"], day=3, month=5, year=2027))
        self.assertEqual((once["rule"], once["every"], once["on"], once["once"]), ("", 1, "2027-05-03", True))
        kind = self.only(self.save(berlin(2027, 1, 6), id=o["id"], kind="nameday", day=3, month=5))
        self.assertEqual((kind["rule"], kind["every"]), ("", 1))

    def test_the_previous_release_can_still_write(self):
        with connection.cursor() as c:
            c.execute("INSERT INTO cards_occasion (person_id, kind, label, day, month, salt) "
                      "VALUES (%s, 'nameday', '', 4, 5, gen_random_uuid()) RETURNING id", [self.person.pk])
            o = Occasion.objects.get(pk=c.fetchone()[0])
        self.assertEqual((o.rule, o.every, o.since), ("", 1, None))
        self.assertEqual(calendar.occurrence(o, berlin(2027, 1, 5))[1], berlin(2027, 5, 4))
        # It reads day and month, which hold the next date of a rule.
        self.only(self.custom(berlin(2027, 1, 5), rule="easter+0"))
        o = Occasion.objects.get(rule="easter+0")
        self.assertEqual((o.day, o.month), (28, 3))

    def test_export(self):
        self.only(self.custom(berlin(2027, 1, 5), rule="1-mon", month=9, every=3, since=2028))
        export = self.client.get("/api/account/export", secure=True).json()["people"][0]["occasions"]
        o, = [o for o in export if o["kind"] == "custom"]
        self.assertEqual((o["rule"], o["every"], o["since"]), ("1-mon", 3, 2028))


@patch.dict("os.environ", ENV)
class DoubleTests(Cards):
    T = berlin(2027, 1, 5)

    def test_the_same_twice_is_refused(self):
        for data in (dict(kind="christmas"), dict(kind="fathersday", region="at"), dict(kind="nameday", day=2, month=3),
                     dict(kind="milestone", label="Prüfung", day=2, month=3, year=2028),
                     dict(kind="custom", label="Treffen", rule="3-sat", month=7),
                     dict(kind="custom", label="Pfingsten", rule="easter+49")):
            self.only(self.save(self.T, **data))
            count = Occasion.objects.count()
            shouted = {**data, **({"label": data["label"].upper()} if "label" in data else {})}
            for again in (data, shouted, {**data, "message": "Anderer Text"}, {**data, "recipient": " lena "}):
                self.assertEqual(self.save(self.T, **again).status_code, 409, again)
            self.assertEqual(Occasion.objects.count(), count)
        # Every year and every second year share a day.
        self.assertEqual(self.save(self.T, kind="nameday", day=2, month=3, every=2, since=2027).status_code, 409)

    def test_once_and_every_year(self):
        party = dict(kind="custom", label="Fest", day=2, month=3)
        self.only(self.save(self.T, **party, year=2027))
        self.assertEqual(self.save(self.T, **party).status_code, 409)
        self.assertEqual(self.save(self.T, **party, year=2027).status_code, 409)
        self.assertEqual(self.save(self.T, **party, year=2028).status_code, 200)
        # Both are over, so the day may now come every year.
        self.assertEqual(self.save(berlin(2028, 5, 1), **party).status_code, 200)

    def test_what_differs_is_welcome(self):
        for data in (dict(kind="christmas"), dict(kind="christmas", recipient="Mama"), dict(kind="holyeve"),
                     dict(kind="fathersday", region="de"), dict(kind="fathersday", region="ch"),
                     dict(kind="nameday", day=2, month=3), dict(kind="nameday", day=3, month=3),
                     dict(kind="custom", label="A", day=2, month=3), dict(kind="custom", label="B", day=2, month=3)):
            self.assertEqual(self.save(self.T, **data).status_code, 200, data)

    def test_recipients_without_a_person(self):
        own = dict(kind="christmas", recipient="Familie Müller", zone="Europe/Berlin", person=None)
        def save(**more):
            data = {k: v for k, v in {**own, **more}.items() if v is not None}
            self.at(self.T)
            return post(self.client, "/api/occasions/save", **data)
        self.assertEqual([save().status_code, save(recipient="familie  müller", zone="UTC").status_code,
                          save(recipient="Familie Maier").status_code], [200, 409, 200])

    def test_changing_one_into_the_other(self):
        first = self.only(self.save(self.T, kind="christmas"))
        second = self.only(self.save(self.T, kind="holyeve"))
        self.assertEqual(self.save(self.T, kind="christmas", id=second["id"]).status_code, 409)
        self.assertEqual(Occasion.objects.get(pk=second["id"]).kind, "holyeve")
        self.assertEqual(self.save(self.T, kind="christmas", id=first["id"], message="x").status_code, 200)

    def test_doubles_from_before_stay_editable(self):
        twins = [Occasion.objects.create(person=self.person, kind="christmas", day=25, month=12) for _ in range(2)]
        for o in twins:
            self.assertEqual(self.save(self.T, kind="christmas", id=o.pk, message="Hallo").status_code, 200)


@patch.dict("os.environ", ENV)
class PreviewTests(Cards):
    def dates(self, t, status=200, **data):
        self.at(t)
        r = post(self.client, "/api/occasions/dates", **{"person": self.person.pk, **data})
        self.assertEqual(r.status_code, status, r.content)
        return r.json()

    def test_day_opening_and_closing_are_three_things(self):
        t = berlin(2026, 12, 28)
        found = self.dates(t, kind="chunjie")
        self.assertEqual(found["dates"][0], dict(on="2027-02-06", opens="2027-02-05T00:00:00+01:00",
                                                 closes="2027-02-09T00:01:00+01:00"))
        self.assertEqual(found["reminders"], [dict(at="2027-02-05T06:00:00+00:00", early=False)])
        self.assertEqual([d["on"] for d in self.dates(t, kind="silvester")["dates"]],
                         ["2026-12-31", "2027-12-31", "2028-12-31"])
        self.assertEqual(self.dates(t, kind="silvester")["dates"][0]["closes"], "2027-01-01T01:00:00+01:00")

    def test_next_dates_of_a_rule(self):
        t = berlin(2027, 1, 5)
        for data, days in ((dict(rule="last-fri", month=11), ["2027-11-26", "2028-11-24", "2029-11-30"]),
                           (dict(rule="easter+0"), ["2027-03-28", "2028-04-16", "2029-04-01"]),
                           (dict(day=29, month=2), ["2027-02-28", "2028-02-29", "2029-02-28"]),
                           (dict(day=29, month=2, every=4, since=2028), ["2028-02-29", "2032-02-29", "2036-02-29"]),
                           (dict(day=1, month=5, year=2027), ["2027-05-01"]), (dict(day=1, month=5, year=2026), []),
                           (dict(day=3, month=1, every=5, since=2027), [])):
            self.assertEqual([d["on"] for d in self.dates(t, kind="custom", **data)["dates"]], days, data)

    def test_reminders_are_the_ones_the_worker_sends(self):
        t = berlin(2027, 1, 5)
        data = dict(kind="custom", rule="3-sat", month=7, early=7, remind=18)
        # A device whose app is too old for it gets none ahead, and none is promised.
        self.assertEqual([r["early"] for r in self.dates(t, **data)["reminders"]], [False])
        self.device.keys["sw"] = 4
        self.device.save()
        found = self.dates(t, **data)["reminders"]
        self.assertEqual(found, [dict(at="2027-07-10T16:00:00+00:00", early=True), dict(at="2027-07-17T16:00:00+00:00", early=False)])
        self.only(self.save(t, label="Treffen", **data))
        for row in found:
            due = datetime.fromisoformat(row["at"])
            self.assertEqual([self.run_at(due - SECOND).call_count, self.run_at(due).call_count], [0, 1], row)
        self.assertEqual(self.dates(t, kind="nameday", day=2, month=3, remind="never")["reminders"], [])
        # Years ahead, and in the zone of the recipient.
        far = self.dates(t, kind="nameday", day=2, month=3, every=5, since=2031)
        self.assertEqual(far["reminders"], [dict(at="2031-03-02T06:00:00+00:00", early=False)])
        self.device.delete()
        self.assertEqual(self.dates(t, kind="christmas")["devices"], 0)

    def test_entered_on_the_day_after_the_hour(self):
        t = berlin(2027, 3, 2, 9)
        data = dict(kind="custom", day=2, month=3)
        self.assertEqual(self.dates(t, **data)["reminders"], [dict(at=t.isoformat(), early=False)])
        self.only(self.save(t, label="Fest", **data))
        self.assertEqual(self.run_at(t).call_count, 1)
        # Afterwards nothing more is planned for today.
        o = Occasion.objects.get(label="Fest")
        self.assertEqual(self.dates(t, id=o.pk, **data)["reminders"], [])

    def test_nothing_is_saved_and_nothing_strange_accepted(self):
        before = Occasion.objects.count(), OccasionLead.objects.count()
        t = berlin(2027, 1, 5)
        self.dates(t, kind="wedding", day=3, month=9, early=7)
        for wrong in (dict(kind="birthday"), dict(kind="custom", rule="x", month=1), dict(kind="wedding"),
                      dict(kind="christmas", label="x"), dict(kind="christmas", zone="UTC"), dict(kind="christmas", id=0)):
            self.dates(t, 400, **wrong)
        self.dates(t, 404, kind="christmas", id=10**9)
        self.dates(t, 404, kind="christmas", person=10**9)
        self.assertEqual((Occasion.objects.count(), OccasionLead.objects.count()), before)


@patch.dict("os.environ", ENV)
class RepeatReminderTests(HolidayBase):
    def make(self, **fields):
        return Occasion.objects.create(**{"person": self.person, "kind": "custom", "label": "Treffen",
                                          "day": 1, "month": 1, **fields})

    def test_found_whatever_day_is_stored(self):
        """The day stored with a rule is from the year it was saved. The worker may not rely on it."""
        Person.objects.filter(pk=self.person.pk).update(day=1, month=1)
        o = self.make(rule="3-sat", month=7, day=17)
        for t, count in ((berlin(2028, 7, 15, 6, 59), 0), (berlin(2028, 7, 15, 7), 1), (berlin(2028, 7, 15, 8), 0),
                         (berlin(2028, 7, 17, 7), 0)):
            self.assertEqual(self.run_at(t).call_count, count, t)
        self.assertEqual(OccasionNotice.objects.get(occasion=o).year, 2028)

    def test_only_in_its_years(self):
        self.make(day=12, month=6, every=3, since=2027)
        for y, count in ((2026, 0), (2027, 1), (2028, 0), (2029, 0), (2030, 1), (2031, 0)):
            self.assertEqual(self.run_at(berlin(y, 6, 12, 7)).call_count, count, y)

    def test_ahead_of_a_rule(self):
        self.device.keys["sw"] = 4
        self.device.save()
        lead = OccasionLead.objects.create(occasion=self.make(rule="easter+0"), days=14)
        self.assertEqual(self.run_at(berlin(2028, 4, 2, 7)).call_count, 1)
        self.assertEqual(LeadNotice.objects.get(lead=lead).year, 2028)
        self.assertEqual(self.run_at(berlin(2028, 4, 2, 8)).call_count, 0)
        self.assertEqual(self.run_at(berlin(2028, 4, 16, 7)).call_count, 1)

    def test_changed_and_back_is_not_sent_again(self):
        o = self.make(rule="3-sat", month=7)
        self.assertEqual(self.run_at(berlin(2027, 7, 17, 7)).call_count, 1)
        t = berlin(2027, 7, 17, 9)
        for rule, month in (("last-sat", 7), ("3-sat", 7)):
            with patch("cards.occasions.now", return_value=t), patch("cards.views.now", return_value=t):
                r = post(self.client, "/api/occasions/save", person=self.person.pk, id=o.pk, kind="custom",
                         label="Treffen", rule=rule, month=month)
            self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(self.run_at(berlin(2027, 7, 17, 10)).call_count, 0)

    def test_keys_fit_their_column(self):
        size = OccasionNotice._meta.get_field("kind").max_length
        for rule in ("3-sat", "last-sun", "easter-48", "easter+60"):
            key = day_key(SimpleNamespace(rule=rule, day=1, month=12))
            self.assertLessEqual(max(len(f"recipient@{key}"), len(f"early@14-{key}")), size)

    def test_a_card_added_later_brings_no_second_push(self):
        self.friend("Mia")
        self.assertEqual(self.run_at(berlin(2027, 12, 25, 7)).call_count, 1)
        self.friend("Ben")
        self.assertEqual(self.run_at(berlin(2027, 12, 25, 8)).call_count, 0)
        self.assertEqual(HolidayNotice.objects.count(), 1)
