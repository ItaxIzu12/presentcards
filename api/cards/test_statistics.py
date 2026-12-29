from datetime import timedelta
from importlib import import_module

from django.apps import apps
from django.contrib.auth.models import User
from django.test import TestCase, Client
from django.utils.timezone import now

from .models import StatisticsOwner, ThemeTotal, Person, Device


class StatisticsTests(TestCase):
    url = "/api/admin/statistics"

    def setUp(self):
        self.owner = User.objects.create_superuser("owner")
        self.friend = User.objects.create_user("friend")
        self.assign = import_module("cards.migrations.0006_statistics").assign_owner
        self.assign(apps, None)

    def send(self, **data):
        return self.client.post("/api/share-count", data, content_type="application/json", secure=True)

    def test_owner_only(self):
        self.assertEqual(self.client.get(self.url, secure=True).status_code, 401)
        self.assertEqual(self.send(theme="jade", kind="shared").status_code, 401)
        for user in (self.friend, User.objects.create_user("staff", is_staff=True),
                     User.objects.create_superuser("other")):
            self.client.force_login(user)
            self.assertFalse(self.client.get("/api/state", secure=True).json()["canViewStats"])
            self.assertEqual(self.client.get(self.url, secure=True).status_code, 403)
        StatisticsOwner.objects.all().delete()
        self.assign(apps, None)
        self.assertFalse(StatisticsOwner.objects.exists())

    def test_aggregate_only(self):
        self.client.force_login(self.friend)
        for kind in ("shared", "shared", "copied"):
            self.assertEqual(self.send(theme="jade", kind=kind).json(), {"ok": True})
        self.assertEqual(self.send(theme="unknown", kind="shared").status_code, 400)
        self.assertEqual(self.send(theme="jade", kind="copied", name="private").status_code, 400)
        self.assertEqual(ThemeTotal.objects.count(), 1)
        Person.objects.create(owner=self.friend, name="private", day=1, month=1, zone="UTC", theme="jade")
        Device.objects.create(owner=self.friend, endpoint="private", keys={}, zone="UTC", mode="local")
        User.objects.filter(pk=self.friend.pk).update(last_login=now()-timedelta(days=31))
        self.client.force_login(self.owner)
        self.assertTrue(self.client.get("/api/state", secure=True).json()["canViewStats"])
        result = self.client.get(self.url, secure=True)
        self.assertIn("no-store", result["Cache-Control"])
        body = result.json()
        self.assertEqual(body.pop("phase")["cardsShared"], 0)
        delivery = body.pop("delivery")
        # Diagnostics carry counts and delays only: no names, endpoints or keys.
        self.assertEqual(delivery["handedOver"], 0)
        self.assertFalse({"name", "endpoint", "keys", "message"} & set(delivery))
        # Sums over all accounts, checked in test_beta.py.
        self.assertEqual({type(n) for n in body.pop("journey").values()}, {int})
        self.assertEqual(body, dict(registered=2, active=1, birthdays=1, devices=1,
            shared=2, copied=1, themes=[dict(theme="jade", shared=2, copied=1, total=3)]))

    def test_csrf(self):
        self.client = Client(enforce_csrf_checks=True)
        self.client.force_login(self.friend)
        self.assertEqual(self.send(theme="jade", kind="shared").status_code, 403)
        self.assertFalse(ThemeTotal.objects.exists())
