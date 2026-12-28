"""Importing people: only what was chosen, all or nothing, and never over an existing entry."""
import json
from threading import Barrier, Thread

from django.contrib.auth.models import User
from django.db import connection
from django.test import Client, TestCase, TransactionTestCase

from . import people_import
from .calendar import CYCLES
from .models import Person, Relation
from .test_own_account import post, rows

LENA = dict(name="Lena Beispiel", day=14, month=3, zone="Europe/Berlin")


class Base:
    def setUp(self):
        self.user = User.objects.create_user("absender", password="ein-langes-passwort")
        self.client.force_login(self.user)

    def add(self, *people, status=200, client=None):
        r = post(client or self.client, "/api/people/import", people=list(people))
        self.assertEqual(r.status_code, status, r.content)
        return r.json()


class ImportTests(Base, TestCase):
    def test_adds_people_like_the_form_does(self):
        self.assertEqual(self.add(LENA, dict(
            name=" Tom Muster ", day=29, month=2, zone="Asia/Tokyo", relation="custom", relationLabel="Chor",
            language="en", formal=True)), {"created": 2, "known": 0})
        lena, tom = Person.objects.order_by("name")
        self.assertEqual((lena.owner, lena.name, lena.day, lena.month, lena.zone, lena.language, lena.formal),
                         (self.user, "Lena Beispiel", 14, 3, "Europe/Berlin", "de", False))
        self.assertEqual((tom.name, tom.relation.label, tom.language, tom.formal), ("Tom Muster", "Chor", "en", True))
        self.assertEqual((lena.message, lena.headline, lena.message_until), ("", "", None))
        self.assertNotEqual(lena.theme, tom.theme)
        self.assertNotEqual(lena.salt, tom.salt)
        # Afterwards both can be opened and saved in the form.
        for p in self.client.get("/api/state", secure=True).json()["people"]:
            self.assertIn(p["theme"], CYCLES["luxury2"])
            self.assertEqual(post(self.client, "/api/save", **p).status_code, 200)

    def test_never_touches_existing_entries(self):
        self.add(LENA)
        Person.objects.update(message="Eigener Text", zone="UTC", language="en")
        before = rows()["cards.Person"]
        self.assertEqual(self.add({**LENA, "name": "lena  BEISPIEL", "relation": "family"}), {"created": 0, "known": 1})
        self.assertEqual(rows()["cards.Person"], before)
        self.assertFalse(Relation.objects.exists())
        # Another birthday is another person. The old entry stays as it is.
        self.assertEqual(self.add({**LENA, "day": 15}, {**LENA, "day": 15}), {"created": 1, "known": 1})
        self.assertEqual(rows()["cards.Person"][:1], before)

    def test_one_bad_row_refuses_all(self):
        for change in ({"day": 31, "month": 2}, {"day": 0}, {"day": "14"}, {"day": True}, {"month": 13}, {"name": " "},
                       {"name": "x" * 81}, {"name": "a\0b"}, {"name": 5}, {"zone": "Mars/Base"}, {"zone": ""},
                       {"zone": "../etc/passwd"}, {"relation": "enemy"}, {"language": "xx"}, {"formal": 1},
                       {"year": 1990}, {"id": 1}, {"owner": 1}, {"message": "Hallo"}):
            with self.subTest(change=change):
                self.add({**LENA, "name": "Tom"}, {**LENA, **change}, status=400)
        for missing in LENA:
            self.add({k: v for k, v in LENA.items() if k != missing}, status=400)
        self.add(status=400)
        self.add("Lena", status=400)
        for body in ({}, {"people": {}}, {"people": [LENA], "replace": True}, []):
            r = self.client.post("/api/people/import", json.dumps(body), content_type="application/json", secure=True)
            self.assertEqual(r.status_code, 400)
        self.assertEqual(self.client.post("/api/people/import", {"people": "x"}, secure=True).status_code, 415)
        self.assertEqual(self.client.get("/api/people/import", secure=True).status_code, 405)
        self.assertFalse(Person.objects.exists())

    def test_size_of_a_request_and_of_an_account(self):
        many = [{**LENA, "name": f"P{i}"} for i in range(people_import.BATCH + 1)]
        self.add(*many, status=400)
        self.assertEqual(self.add(*many[1:])["created"], people_import.BATCH)
        self.assertEqual(Person.objects.values("theme").distinct().count(), len(CYCLES["luxury2"]))
        limit, people_import.ACCOUNT = people_import.ACCOUNT, people_import.BATCH + 1
        try:
            refusal = self.add({**LENA, "name": "Neu 1"}, {**LENA, "name": "Neu 2"}, status=409)
            self.assertIn("höchstens", refusal["error"])
            self.assertEqual(Person.objects.count(), people_import.BATCH)
            self.add({**LENA, "name": "Neu 1"})
        finally:
            people_import.ACCOUNT = limit

    def test_accounts_are_apart(self):
        other = Client()
        other.force_login(User.objects.create_user("andere", password="ein-langes-passwort"))
        self.add(LENA)
        # Not even the count tells that someone else knows this person.
        self.assertEqual(self.add(LENA, client=other), {"created": 1, "known": 0})
        self.add(LENA, client=Client(), status=401)
        self.assertEqual(Client(enforce_csrf_checks=True).post(
            "/api/people/import", {"people": [LENA]}, content_type="application/json", secure=True).status_code, 403)
        self.assertEqual(Person.objects.count(), 2)


class ParallelTests(Base, TransactionTestCase):
    def test_a_double_tap_adds_once(self):
        start, answers = Barrier(2), []

        def send():
            client = Client()
            client.force_login(self.user)
            start.wait()
            answers.append(client.post("/api/people/import", {"people": [LENA]}, content_type="application/json",
                                       secure=True).json())
            connection.close()

        threads = [Thread(target=send) for _ in range(2)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        self.assertEqual(sorted(a["created"] for a in answers), [0, 1])
        self.assertEqual(Person.objects.count(), 1)
