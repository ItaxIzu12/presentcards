from datetime import datetime, timezone
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase, TransactionTestCase

from worker import candidates
from .models import Device, Person


class ReminderBatchTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("test")
        Device.objects.create(owner=self.user, endpoint="test", keys={}, zone="UTC", mode="recipient", hour=0)

    def person(self, day, month, zone="UTC"):
        return Person(owner=self.user, name="Test", day=day, month=month, zone=zone, theme="jade")

    def test_timezone_edges_and_new_year(self):
        Person.objects.bulk_create([self.person(31, 12, "Etc/GMT+12"),
                                    self.person(1, 1, "Pacific/Kiritimati")])
        t = datetime(2026, 12, 31, 18, tzinfo=timezone.utc)
        self.assertCountEqual([row[2] for row in candidates(t)], [2026, 2027])
        t = datetime(2027, 1, 1, 11, tzinfo=timezone.utc)
        self.assertEqual([row[2] for row in candidates(t)], [2026])

    def test_leap_year_and_bounded_queries(self):
        Person.objects.bulk_create([self.person(29, 2) for _ in range(520)])
        with self.assertNumQueries(6):
            self.assertEqual(len(list(candidates(datetime(2027, 2, 28, 12, tzinfo=timezone.utc)))), 520)
        self.assertFalse(list(candidates(datetime(2028, 2, 28, 12, tzinfo=timezone.utc))))


class RefreshTests(TransactionTestCase):
    def test_revalidate_change_rollover_and_account_switch(self):
        user = User.objects.create_user("test")
        self.client.force_login(user)
        person = Person.objects.create(owner=user, name="A", day=1, month=1, zone="UTC", theme="jade")

        def read(tag=""):
            return self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag)

        with patch("cards.views.now", return_value=datetime(2027, 1, 1, 23, 59, tzinfo=timezone.utc)):
            tag = read()["ETag"]
            self.assertEqual(read(tag).status_code, 304)
            person.name = "B"
            person.save()
            updated = read(tag)
            self.assertEqual(updated.json()["people"][0]["name"], "B")
        with patch("cards.views.now", return_value=datetime(2027, 1, 2, 0, 1, tzinfo=timezone.utc)):
            refreshed = read(updated["ETag"])
            self.assertEqual(refreshed.json()["people"][0]["occurrenceYear"], 2028)
            self.client.force_login(User.objects.create_user("other"))
            self.assertEqual(read(refreshed["ETag"]).json()["people"], [])
