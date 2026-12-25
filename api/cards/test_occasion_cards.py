"""Cards of occasions: dates, how long a link is open, texts and privacy."""
import json
from datetime import date, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.test import SimpleTestCase

from . import calendar, holidays, occasions
from .models import Bucket, CardEvent, HolidayNotice, Occasion, OccasionNotice, Person
from .test_occasions import Base
from .test_own_account import post
from .test_reliability import ENV, berlin


def item(kind, day=1, month=1, year=None, region="", zone="Europe/Berlin"):
    return SimpleNamespace(kind=kind, day=day, month=month, year=year, region=region, zone=zone)


class DateTests(SimpleTestCase):
    def test_movable_holidays(self):
        # Published dates, not worked out with the code under test.
        for y, easter, mother, de, at, ch in (
                (2024, "03-31", "05-12", "05-09", "06-09", "06-02"),
                (2025, "04-20", "05-11", "05-29", "06-08", "06-01"),
                (2026, "04-05", "05-10", "05-14", "06-14", "06-07"),
                (2027, "03-28", "05-09", "05-06", "06-13", "06-06"),
                (2028, "04-16", "05-14", "05-25", "06-11", "06-04"),
                (2038, "04-25", "05-09", "06-03", "06-13", "06-06")):
            self.assertEqual(calendar.easter(y), date.fromisoformat(f"{y}-{easter}"))
            self.assertEqual(calendar.day_in(item("mothersday"), y), date.fromisoformat(f"{y}-{mother}"))
            for region, day in (("de", de), ("at", at), ("ch", ch)):
                self.assertEqual(calendar.day_in(item("fathersday", region=region), y),
                                 date.fromisoformat(f"{y}-{day}"), (y, region))

    def test_how_long_cards_are_open(self):
        for o, start, end in (
                (item("christmas", 25, 12), (2026, 12, 25), (2026, 12, 27)),
                (item("newyear", 1, 1), (2027, 1, 1), (2027, 1, 7)),
                (item("marriage", 12, 6, 2027), (2027, 6, 12), (2027, 6, 19)),
                (item("marriage", 26, 3, 2027), (2027, 3, 26), (2027, 4, 2)),  # the clock changes on the 28th
                (item("wedding", 12, 6), (2027, 6, 12), (2027, 6, 13)),
                (item("mothersday"), (2027, 5, 9), (2027, 5, 10)),
                (item("milestone", 3, 9, 2027), (2027, 9, 3), (2027, 9, 4))):
            year, first, last = calendar.occurrence(o, berlin(2026, 12, 23, 12))
            self.assertEqual((year, first, last), (start[0], berlin(*start), berlin(*end, 0, 1)), o.kind)

    def test_birthdays_keep_their_window(self):
        p = SimpleNamespace(day=29, month=2, zone="Asia/Tokyo")
        for y, day in ((2027, 28), (2028, 29)):
            start = datetime(y, 2, day, tzinfo=ZoneInfo("Asia/Tokyo"))
            self.assertEqual(calendar.window(p, y), (start, start + timedelta(days=1, minutes=1)))
            self.assertEqual(calendar.card_window(p, y), calendar.window(p, y))

    def test_new_year_card_belongs_to_the_year_that_began(self):
        self.assertEqual(calendar.occurrence(item("newyear"), berlin(2027, 1, 6, 23))[0], 2027)
        self.assertEqual(calendar.occurrence(item("newyear"), berlin(2027, 1, 7, 0, 1))[0], 2028)

    def test_event_that_happens_once_ends(self):
        o = item("marriage", 12, 6, 2027)
        self.assertEqual(calendar.occurrence(o, berlin(2027, 6, 19))[0], 2027)
        self.assertIsNone(calendar.occurrence(o, berlin(2027, 6, 19, 0, 1)))


@patch.dict("os.environ", ENV)
class CardTests(Base):
    def at(self, t):
        for place in ("cards.views.now", "cards.occasions.now"):
            p = patch(place, return_value=t)
            p.start()
            self.addCleanup(p.stop)
        Bucket.objects.all().delete()

    def save(self, t, **data):
        self.at(t)
        return post(self.client, "/api/occasions/save", **{"person": self.person.pk, **data})

    def only(self, response):
        self.assertEqual(response.status_code, 200, response.content)
        found = {o["id"]: o for o in response.json()["people"][0]["occasions"]}
        return found[max(found)]

    def open(self, t, link, op="card"):
        self.at(t)
        self.client.logout()
        response = post(self.client, "/api/" + op, link=link)
        self.client.force_login(self.user)
        return response

    TEXT = dict(theme="starlight", language="en", recipient="Lena & Tom", headline="Merry Christmas",
                message="Hello\nyou two", closing="Yours", signature="Anna")

    def test_card_opens_only_in_its_window(self):
        o = self.only(self.save(berlin(2026, 12, 1), kind="christmas", **self.TEXT))
        self.assertEqual((o["day"], o["month"], o["year"], o["once"], o["past"]), (25, 12, 2026, False, False))
        for t, status in ((berlin(2026, 12, 24, 23, 59), 404), (berlin(2026, 12, 25), 200),
                          (berlin(2026, 12, 27), 200), (berlin(2026, 12, 27, 0, 1), 404)):
            self.assertEqual(self.open(t, o["link"]).status_code, status, t)
        self.assertEqual(self.open(berlin(2026, 12, 25), o["link"]).json(), dict(
            kind="christmas", name="Lena & Tom", plural=False, formal=False, we=False, expires="2026-12-27T00:01:00+01:00",
            senders=[dict(name="Anna", style="vibes", drawing="")],
            **{k: v for k, v in self.TEXT.items() if k != "recipient"}))
        self.assertFalse(CardEvent.objects.exists())

    def test_private_label_never_leaves_the_account(self):
        o = self.only(self.save(berlin(2027, 1, 2), kind="custom", label="Todestag von Opa", day=3, month=1))
        card = self.open(berlin(2027, 1, 3), o["link"])
        self.assertEqual(set(card.json()), {"kind", "theme", "language", "plural", "formal", "we", "headline", "message", "closing",
                                            "signature", "senders", "name", "expires"})
        self.assertNotIn("Opa", card.content.decode())
        self.assertEqual((card.json()["name"], card.json()["theme"]), ("Lena", "horizon"))

    def test_links_of_birthdays_and_occasions_never_mix(self):
        t = berlin(2027, 3, 15, 9)
        o = self.only(self.save(t, kind="custom", label="Umzug", day=15, month=3))
        Occasion.objects.filter(pk=o["id"]).update(id=self.person.pk + 1000)
        birthday = calendar.token(self.person, 2027)
        self.assertEqual(self.open(t, birthday).status_code, 200)
        for wrong in ("o" + birthday, o["link"][1:], o["link"] + "0", "o", "o1", o["link"].upper(),
                      o["link"].replace(".2027.", ".2028.")):
            self.assertEqual(self.open(t, wrong).status_code, 404, wrong)
        self.assertEqual(self.open(t, o["link"], "card-interest").status_code, 404)

    def test_link_ends_with_renewal_new_date_name_and_account(self):
        t = berlin(2026, 12, 25, 9)
        o = self.only(self.save(t, kind="christmas"))
        same = self.only(self.save(t, id=o["id"], kind="christmas", headline="Neu"))
        self.assertEqual(same["link"], o["link"])
        other = self.only(self.save(t, id=o["id"], kind="christmas", recipient="Familie Beispiel"))
        self.assertNotEqual(other["link"], o["link"])
        self.assertEqual(self.open(t, o["link"]).status_code, 404)
        renewed = self.only(post(self.client, "/api/occasions/renew", id=o["id"]))
        self.assertEqual(self.open(t, other["link"]).status_code, 404)
        self.assertEqual(self.open(t, renewed["link"]).status_code, 200)
        self.user.is_active = False
        self.user.save()
        self.assertEqual(post(self.client, "/api/card", link=renewed["link"]).status_code, 404)

    def test_name_on_the_card_is_only_kept_when_it_differs(self):
        t = berlin(2026, 12, 25, 9)
        person = Person.objects.filter(pk=self.person.pk)
        before = person.values().get()
        # The form is filled with the person's name: nothing to store twice.
        o = self.only(self.save(t, kind="christmas", recipient=" Lena "))
        self.assertEqual(Occasion.objects.get(pk=o["id"]).recipient, "")
        self.assertEqual(self.open(t, o["link"]).json()["name"], "Lena")
        # Stored twice by an earlier version: tidied up, and the shared link lives on.
        Occasion.objects.filter(pk=o["id"]).update(recipient="Lena")
        same = self.only(self.save(t, id=o["id"], kind="christmas", recipient="Lena"))
        self.assertEqual((same["recipient"], same["link"]), ("", o["link"]))
        # A name of its own changes this card and nothing about the person or the reminder.
        self.assertEqual(self.run_at(t).call_count, 1)
        notices = list(OccasionNotice.objects.values())
        own = self.only(self.save(t, id=o["id"], kind="christmas", recipient="Mama"))
        self.assertEqual(self.open(t, own["link"]).json()["name"], "Mama")
        self.assertEqual(person.values().get(), before)
        self.assertEqual(list(OccasionNotice.objects.values()), notices)
        self.assertFalse(self.run_at(t).called)
        # Without a name of its own the card follows the person.
        self.save(t, id=o["id"], kind="christmas", recipient="")
        person.update(name="Lena Neu")
        link = post(self.client, "/api/occasions/renew", id=o["id"])
        self.assertEqual(self.open(t, self.only(link)["link"]).json()["name"], "Lena Neu")

    def test_text_is_removed_after_the_card(self):
        o = self.only(self.save(berlin(2026, 12, 24, 9), kind="christmas", **self.TEXT))
        self.run_at(berlin(2026, 12, 26, 12))
        self.assertEqual(Occasion.objects.get(pk=o["id"]).message, "Hello\nyou two")
        self.run_at(berlin(2026, 12, 27, 0, 1))
        row = Occasion.objects.get(pk=o["id"])
        self.assertEqual((row.headline, row.message, row.closing, row.signature, row.message_until),
                         ("", "", "", "", None))
        self.assertEqual((row.theme, row.language, row.recipient), ("starlight", "en", "Lena & Tom"))

    def test_event_that_happens_once(self):
        t = berlin(2027, 6, 1)
        self.assertEqual(self.save(t, kind="marriage", day=12, month=6).status_code, 400)
        self.assertEqual(self.save(t, kind="marriage", day=12, month=5, year=2027).status_code, 400)
        self.assertEqual(self.save(t, kind="marriage", day=29, month=2, year=2029).status_code, 400)
        Occasion.objects.all().delete()
        o = self.only(self.save(t, kind="marriage", day=12, month=6, year=2027))
        self.assertTrue(o["once"])
        self.assertEqual(self.run_at(berlin(2027, 6, 12, 7)).call_count, 1)
        self.assertFalse(self.run_at(berlin(2027, 6, 13, 7)).called)  # the card is open, the day is over
        self.assertFalse(self.run_at(berlin(2028, 6, 12, 7)).called)
        self.at(berlin(2027, 7, 1))
        past = self.client.get("/api/state", secure=True)
        shown = past.json()["people"][0]["occasions"][0]
        self.assertEqual((shown["past"], shown["link"], shown["year"]), (True, "", 2027))
        # A past event must not keep the state from being cached.
        self.assertEqual(self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=past["ETag"]).status_code, 304)
        self.assertEqual(self.api("save", berlin(2027, 7, 1), id=self.person.pk, name="Lena", day=15, month=3,
                                  theme="jade", zone="Asia/Tokyo").status_code, 200)

    def test_editor_opened_before_the_day_ended(self):
        o = self.only(self.save(berlin(2026, 12, 26), kind="christmas"))
        late = self.save(berlin(2026, 12, 28), id=o["id"], kind="christmas", occurrence=2026, message="Alt")
        self.assertEqual(late.status_code, 409)
        self.assertIn("vorbei", late.json()["error"])

    def test_every_kind_has_its_own_designs(self):
        t = berlin(2027, 1, 10)
        for kind, (dates, themes) in occasions.KINDS.items():
            if kind in occasions.RETIRED:
                continue  # see test_holidays.py
            Occasion.objects.all().delete()
            fields = dict(kind=kind, day=12, month=6, year=2027, label="Etwas" if kind in occasions.LABELLED else "")
            for theme in {x for _, y in occasions.KINDS.values() for x in y} | {"onyx"}:
                Occasion.objects.all().delete()
                self.assertEqual(self.save(t, theme=theme, **fields).status_code, 200 if theme in themes else 400,
                                 (kind, theme))
            Occasion.objects.all().delete()
            self.assertEqual(self.only(self.save(t, **fields))["theme"], themes[0])

    def test_older_app_keeps_the_card_and_a_new_kind_drops_a_foreign_design(self):
        t = berlin(2026, 12, 1)
        o = self.only(self.save(t, kind="wedding", day=1, month=5, theme="lantern", message="Hallo"))
        kept = self.only(self.save(t, id=o["id"], kind="wedding", day=2, month=5))
        self.assertEqual((kept["theme"], kept["message"]), ("lantern", "Hallo"))
        self.assertEqual(self.only(self.save(t, id=o["id"], kind="nameday", day=2, month=5))["theme"], "horizon")


@patch.dict("os.environ", ENV)
class HolidayReminderTests(Base):
    def setUp(self):
        super().setUp()
        Occasion.objects.all().delete()

    def test_movable_holiday_is_found_every_year(self):
        self.add("mothersday", 1, 1)
        o = self.add("fathersday", 1, 1)
        Occasion.objects.filter(pk=o.pk).update(region="at")
        for day, count in ((berlin(2027, 1, 1, 7), 0), (berlin(2027, 5, 6, 7), 0), (berlin(2027, 5, 9, 7), 1),
                           (berlin(2027, 6, 13, 7), 1), (berlin(2028, 5, 14, 7), 1)):
            self.assertEqual(self.run_at(day).call_count, count, day)

    def test_christmas_cards_share_one_notification(self):
        ben = Person.objects.create(owner=self.user, name="Ben", day=1, month=8, zone="Europe/Berlin", theme="jade")
        self.add("christmas", 24, 12)
        self.add("christmas", 24, 12, person=ben)
        self.device.keys["showName"] = True
        self.device.save()
        push = self.run_at(berlin(2026, 12, 25, 7))
        sent = self.sent(push)
        self.assertEqual([(p["w"], p["g"], p["n"], "name" in p) for p in sent], [("christmas", 1, 2, False)])
        self.assertEqual(push.call_args.kwargs["headers"]["Topic"], "sealdaygchristmas2026")
        self.assertEqual(HolidayNotice.objects.get().status, "delivered")
        self.assertFalse(self.run_at(berlin(2026, 12, 26, 7)).called)

    def test_public_holiday_may_be_named_without_a_name(self):
        self.add("mothersday", 1, 1)
        sent = self.sent(self.run_at(berlin(2027, 5, 9, 7)))[0]
        self.assertEqual((sent["w"], "name" in sent, "g" in sent), ("mothersday", False, True))
        self.assertNotIn("Lena", json.dumps(sent))

    def test_topics_are_valid_for_push_services(self):
        for kind in occasions.PUBLIC:
            for region in ("", "at"):
                holiday, = holidays.group([Occasion(kind=kind, region=region, account_id=1)])
                self.assertRegex(__import__("worker").topic(SimpleNamespace(year=2027), holiday),
                                 r"^[A-Za-z0-9_-]{1,32}$")
