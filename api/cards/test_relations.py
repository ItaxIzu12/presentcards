"""What an account notes about a person: optional, private, and never twice."""
from threading import Barrier, Thread
from unittest.mock import patch

from django.contrib.auth.models import User
from django.db import connection
from django.test import Client, TestCase, TransactionTestCase
from django.utils.timezone import now

from .calendar import occurrence, token
from .models import Person, Relation
from .test_own_account import post


class Base:
    def setUp(self):
        self.user = User.objects.create_user("absender", password="ein-langes-passwort")
        self.client.force_login(self.user)
        t = now()
        self.today = dict(day=t.day, month=t.month)

    def save(self, status=200, client=None, **data):
        r = post(client or self.client, "/api/save",
                 **{"name": "Lena", "day": 15, "month": 3, "zone": "UTC", "theme": "jade", **data})
        self.assertEqual(r.status_code, status, r.content)
        return r.json()

    def one(self, data, name="Lena"):
        found, = [p for p in data["people"] if p["name"] == name]
        return found


class RelationTests(Base, TestCase):
    def test_name_and_birthday_are_enough(self):
        p = self.one(self.save())
        self.assertEqual((p["relation"], p["relationLabel"], p["language"], p["formal"]), ("", "", "de", False))
        self.assertFalse(Relation.objects.exists())

    def test_saved_changed_and_removed(self):
        p = self.one(self.save(relation="colleague", language="en", formal=True))
        self.assertEqual((p["relation"], p["language"], p["formal"]), ("colleague", "en", True))
        # An older app does not know these fields and must not clear them.
        p = self.one(self.save(id=p["id"], message="Hallo"))
        self.assertEqual((p["relation"], p["language"], p["formal"]), ("colleague", "en", True))
        p = self.one(self.save(id=p["id"], relation="custom", relationLabel="  Chor   am Dienstag "))
        self.assertEqual((p["relation"], p["relationLabel"]), ("custom", "Chor am Dienstag"))
        # Only an own category has a label.
        p = self.one(self.save(id=p["id"], relation="friend", relationLabel="Chor"))
        self.assertEqual((p["relation"], p["relationLabel"]), ("friend", ""))
        p = self.one(self.save(id=p["id"], relation="", language="de", formal=False))
        self.assertEqual((p["relation"], p["language"], p["formal"]), ("", "de", False))
        self.assertFalse(Relation.objects.exists())

    def test_one_spelling_per_own_category_and_account(self):
        other = Client()
        other.force_login(User.objects.create_user("andere", password="ein-langes-passwort"))
        self.save(client=other, relation="custom", relationLabel="CHOR")
        self.save(relation="custom", relationLabel="Chor")
        tom = self.one(self.save(name="Tom", relation="custom", relationLabel="chor"), "Tom")
        self.assertEqual(tom["relationLabel"], "Chor")
        # The only one in a category can still be spelled differently.
        self.save(id=self.one(self.save(id=tom["id"], name="Tom", relation="friend"))["id"],
                  relation="custom", relationLabel="chor")
        self.assertEqual(sorted(Relation.objects.filter(kind="custom").values_list("label", flat=True)),
                         ["CHOR", "chor"])

    def test_bad_values_are_refused(self):
        for data in ({"relation": "enemy"}, {"relation": None}, {"relation": ["family"]}, {"relation": "custom"},
                     {"relation": "custom", "relationLabel": "  "}, {"relation": "custom", "relationLabel": "x" * 31},
                     {"relation": "custom", "relationLabel": 5}, {"relation": "custom", "relationLabel": "a\0b"},
                     {"language": "xx"}, {"language": None}, {"formal": 1}, {"formal": "true"},
                     {"plural": 1}, {"plural": None}, {"we": "true"}):
            with self.subTest(data=data):
                self.save(400, **data)
        self.assertFalse(Person.objects.exists())

    def test_card_speaks_the_language_and_says_nothing_else(self):
        plain = self.one(self.save(**self.today))
        self.save(name="Herr Muster", relation="custom", relationLabel="Geheime Gruppe", language="en",
                  formal=True, **self.today)
        muster = Person.objects.get(name="Herr Muster")

        def card(link):
            r = post(Client(), "/api/card", link=link)
            self.assertEqual(r.status_code, 200)
            self.assertNotIn("Geheime", r.content.decode())
            return r.json()
        usual = {"name", "theme", "headline", "message", "signature", "senders", "expires"}
        # Cards that exist answer exactly as before.
        self.assertEqual(set(card(plain["link"])), usual)
        shown = card(token(muster, occurrence(muster, now())[0]))
        self.assertEqual(set(shown), usual | {"language", "formal"})
        self.assertEqual((shown["language"], shown["formal"]), ("en", True))

    def test_voice_is_kept_and_printed(self):
        p = self.one(self.save(plural=True, we=True, **self.today))
        self.assertEqual((p["plural"], p["we"], p["formal"]), (True, True, False))
        shown = post(Client(), "/api/card", link=p["link"]).json()
        self.assertEqual((shown["plural"], shown["we"]), (True, True))
        self.assertNotIn("formal", shown)
        # The previous version does not send them and must not reset them.
        p = self.one(self.save(id=p["id"], message="Hallo", **self.today))
        self.assertEqual((p["plural"], p["we"]), (True, True))
        # Nor does a name decide: that is only a suggestion of the form.
        tom = self.one(self.save(name="Lena & Tom"), "Lena & Tom")
        self.assertEqual((tom["plural"], tom["we"]), (False, False))

    def test_links_survive(self):
        before = self.one(self.save())
        after = self.one(self.save(id=before["id"], relation="family", language="en", formal=True, plural=True, we=True))
        self.assertEqual(before["link"], after["link"])

    def test_nobody_is_entered_twice(self):
        p = self.one(self.save())
        for name in ("Lena", " lena ", "LENA"):
            self.assertIn("schon in deiner Liste", self.save(409, name=name)["error"])
        self.save(name="Lena", day=16)  # another person with the same name
        self.save(name="Lena B.")
        self.save(id=p["id"], message="Hallo")  # her own entry is not in its way
        other = Client()
        other.force_login(User.objects.create_user("andere", password="ein-langes-passwort"))
        self.save(client=other)
        # Nor by moving one onto the other.
        moved = Person.objects.get(owner=self.user, day=16)
        self.save(409, id=moved.pk, name="Lena", day=15)
        moved.refresh_from_db()
        self.assertEqual(moved.day, 16)

    def test_old_duplicates_stay_editable(self):
        rows = [Person.objects.create(owner=self.user, name="Lena", day=15, month=3, zone="UTC", theme="jade")
                for _ in range(2)]
        self.save(id=rows[1].pk, message="Hallo")
        self.assertEqual(Person.objects.count(), 2)

    def test_previous_release_can_write_and_delete(self):
        """It knows neither the columns nor the table."""
        p = self.one(self.save(relation="family"))
        with connection.cursor() as c:
            c.execute("INSERT INTO cards_person (owner_id, name, day, month, zone, theme, rotation, headline, message,"
                      " signature, salt) VALUES (%s, 'Tom', 1, 1, 'UTC', 'jade', 'fixed', '', '', '',"
                      " gen_random_uuid())", [self.user.pk])
            c.execute("DELETE FROM cards_person WHERE id = %s", [p["id"]])
            c.execute("SET CONSTRAINTS ALL IMMEDIATE")
        tom = Person.objects.get()
        self.assertEqual((tom.language, tom.formal, Relation.objects.count()), ("de", False, 0))


class CommittedTests(Base, TransactionTestCase):
    # xmin only changes from one transaction to the next.
    def test_state_notices_every_change(self):
        p = self.one(self.save())
        # Without touching the person: another table does not show in its row.
        changes = (lambda: Relation.objects.create(person_id=p["id"], kind="family"),
                   lambda: Relation.objects.update(kind="friend"), lambda: Relation.objects.all().delete())
        with patch("cards.views.now", return_value=now()):
            tag = self.client.get("/api/state", secure=True)["ETag"]
            for change, kind in zip(changes, ("family", "friend", "")):
                self.assertEqual(self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag).status_code, 304)
                change()
                fresh = self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag)
                self.assertEqual((fresh.status_code, fresh.json()["people"][0]["relation"]), (200, kind))
                tag = fresh["ETag"]

    def test_two_requests_at_once_create_one_person(self):
        start, answers = Barrier(2), []

        def tap():
            try:
                client = Client()
                client.force_login(self.user)
                start.wait(10)
                answers.append(post(client, "/api/save", name="Lena", day=15, month=3, zone="UTC",
                                    theme="jade").status_code)
            finally:
                connection.close()
        threads = [Thread(target=tap) for _ in range(2)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(30)
        self.assertEqual(sorted(answers), [200, 409])
        self.assertEqual(Person.objects.count(), 1)
