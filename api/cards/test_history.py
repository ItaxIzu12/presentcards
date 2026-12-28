"""The years in which a card was shared: private, and without any effect on a link."""
from datetime import datetime, timezone
from unittest.mock import patch

from django.contrib.auth.models import User
from django.db import connection
from django.test import TransactionTestCase
from django.test.utils import CaptureQueriesContext

from .calendar import token
from .models import CardEvent, Person

DAY = datetime(2027, 3, 15, 12, tzinfo=timezone.utc)


class HistoryTests(TransactionTestCase):
    def setUp(self):
        self.user = User.objects.create_user("owner")
        self.person = Person.objects.create(owner=self.user, name="Lena", day=15, month=3, zone="UTC", theme="jade")
        self.client.force_login(self.user)

    def event(self, year, kind="shared", person=None):
        CardEvent.objects.create(person=person or self.person, year=year, kind=kind)

    def state(self, tag="", at=DAY):
        with patch("cards.views.now", return_value=at):
            return self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag)

    def years(self, **options):
        return [p["shared"] for p in self.state(**options).json()["people"]]

    def card(self, year, at=DAY):
        with patch("cards.views.now", return_value=at):
            return self.client.post("/api/card", {"link": token(self.person, year)},
                                    content_type="application/json", secure=True)

    def test_years_in_order_and_only_of_shared_cards(self):
        self.assertEqual(self.years(), [[]])
        for year, kind in ((2026, "shared"), (2024, "shared"), (2025, "opened"), (2025, "interest")):
            self.event(year, kind)
        self.assertEqual(self.years(), [[2024, 2026]])

    def test_never_those_of_another_account(self):
        other = Person.objects.create(owner=User.objects.create_user("other"), name="Tom", day=1, month=1, zone="UTC", theme="jade")
        self.event(2026, person=other)
        self.assertEqual(self.years(), [[]])

    def test_sharing_changes_the_state_and_opening_does_not(self):
        tag = self.state()["ETag"]
        self.assertEqual(self.card(2027).status_code, 200)
        self.assertTrue(CardEvent.objects.filter(kind="opened").exists())
        self.assertEqual(self.state(tag).status_code, 304)
        with patch("cards.statistics.now", return_value=DAY):
            self.assertEqual(self.client.post(
                "/api/share-count", {"id": self.person.pk, "theme": "jade", "kind": "copied"},
                content_type="application/json", secure=True).status_code, 200)
        self.assertEqual(self.years(tag=tag), [[2027]])

    def test_saving_answers_with_the_years_too(self):
        self.event(2026)
        with patch("cards.views.now", return_value=DAY):
            saved = self.client.post("/api/save", {
                "id": self.person.pk, "name": "Lena", "day": 15, "month": 3, "zone": "UTC", "theme": "jade", "message": ""},
                content_type="application/json", secure=True)
        self.assertEqual((saved.status_code, saved.json()["people"][0]["shared"]), (200, [2026]))

    def test_a_shared_card_opens_no_earlier_and_no_longer(self):
        before = self.card(2027).json()
        for year in (2026, 2027):
            self.event(year)
        after = self.card(2027).json()
        self.assertEqual(after, before)
        self.assertNotIn("shared", after)
        self.assertEqual(self.card(2026).status_code, 404)
        self.assertEqual(self.card(2027, datetime(2027, 3, 16, 0, 1, tzinfo=timezone.utc)).status_code, 404)

    def test_many_people_need_no_further_queries(self):
        def queries():
            with patch("cards.views.now", return_value=DAY):
                with CaptureQueriesContext(connection) as seen:
                    self.client.get("/api/state", secure=True)
            return len(seen)
        self.event(2026)
        first = queries()
        for n in range(5):
            self.event(2026, person=Person.objects.create(
                owner=self.user, name=f"P{n}", day=1, month=1, zone="UTC", theme="jade"))
        self.assertEqual(queries(), first)
