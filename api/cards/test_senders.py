"""Several senders and drawn signatures: checked, private, gone with the card."""
import json
from datetime import timedelta

from django.contrib.auth.models import User
from django.db import IntegrityError, connection, transaction
from django.test import TestCase
from django.utils.timezone import now
from unittest.mock import patch

import worker
from . import senders
from .calendar import occurrence, token
from .models import Occasion, Person, Signer
from .test_own_account import post
from .views import people_of

LINES = "AAAAfQPo fQAAAAPo"  # two strokes from edge to edge
ANNA = dict(name="Deine Anna", style="caveat", drawing="")
BEN = dict(name="Ben", style="drawn", drawing=LINES)


class SenderTests(TestCase):
    def setUp(self):
        self.t = now()
        self.user = User.objects.create_user("owner")
        self.client.force_login(self.user)
        self.data = dict(name="Mira", day=self.t.day, month=self.t.month, zone="UTC", theme="onyx")
        self.person = Person.objects.create(owner=self.user, **self.data)
        self.day = dict(person=self.person.pk, kind="custom", label="Umzug", day=self.t.day, month=self.t.month)

    def save(self, **fields):
        return post(self.client, "/api/save", id=self.person.pk, **self.data, **fields)

    def card(self, link=None):
        self.person.refresh_from_db()
        response = post(self.client_class(), "/api/card",
                        link=link or token(self.person, occurrence(self.person, now())[0]))
        return response.json()

    def test_birthday_card_with_several_senders(self):
        state = self.save(senders=[{**ANNA, "name": "  Deine   Anna "}, BEN]).json()
        self.assertEqual(state["people"][0]["senders"], [ANNA, BEN])
        card = self.card()
        self.assertEqual((card["senders"], card["signature"]), ([ANNA, BEN], "Deine Anna, Ben"))
        self.assertEqual(self.save(senders=[BEN]).json()["people"][0]["senders"], [BEN])
        self.assertEqual(self.save(senders=[]).json()["people"][0]["senders"], [])
        self.assertFalse(Signer.objects.exists())
        self.assertEqual(self.card()["senders"], [])

    def test_occasion_card_with_senders(self):
        state = post(self.client, "/api/occasions/save", **self.day, senders=[ANNA, BEN]).json()
        o = state["people"][0]["occasions"][0]
        self.assertEqual((o["senders"], state["people"][0]["senders"]), ([ANNA, BEN], []))
        self.assertEqual(self.card(o["link"])["senders"], [ANNA, BEN])
        # An app that knows neither field leaves both as they are.
        state = post(self.client, "/api/occasions/save", **self.day, id=o["id"], headline="Neu").json()
        self.assertEqual(state["people"][0]["occasions"][0]["senders"], [ANNA, BEN])

    def test_refused_input(self):
        point = "AAAA"
        for wrong in (
            "Anna", {}, [1], [{}], [{"name": "Anna"}], [{**ANNA, "extra": 1}], [ANNA] * 7,
            [{**ANNA, "name": " "}], [{**ANNA, "name": "x" * 61}], [{**ANNA, "name": "a\0"}], [{**ANNA, "name": 1}],
            [{**ANNA, "style": "comic"}], [{**ANNA, "style": ["caveat"]}], [{**ANNA, "drawing": LINES}],
            *([{**BEN, "drawing": d}] for d in (
                "", " ", "AAA", point + " ", " " + point, point + "  " + point, point + "\n", "<svg", "M0 0L1",
                "fRAA", "AAPp", point * 351, None, 5, [point])),
        ):
            self.assertEqual(self.save(senders=wrong).status_code, 400, wrong)
            self.assertEqual(post(self.client, "/api/occasions/save", **self.day, senders=wrong).status_code, 400, wrong)
        self.assertFalse(Signer.objects.exists())
        self.assertFalse(Occasion.objects.exists())

    def test_the_largest_card_fits_into_one_request(self):
        full = [dict(name="ß" * 60, style="drawn", drawing="fQPo" * 350)] * senders.LIMIT
        text = dict(headline="ß" * 90, message="€" * 1200, closing="ß" * 60, recipient="ß" * 80)
        body = json.dumps({**self.day, "senders": full, **text}, ensure_ascii=False)
        self.assertLess(len(body.encode()), 16000)
        response = self.client.post("/api/occasions/save", body, "application/json", secure=True)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["people"][0]["occasions"][0]["senders"]), senders.LIMIT)

    def test_senders_are_removed_with_the_card(self):
        self.save(senders=[ANNA, BEN])
        post(self.client, "/api/occasions/save", **self.day, senders=[BEN])
        worker.tick()
        self.assertEqual(Signer.objects.count(), 3)
        with patch("worker.now", return_value=self.t + timedelta(days=3)):
            worker.tick()
        self.assertFalse(Signer.objects.exists())

    def test_an_older_app_or_release_writes_only_the_text(self):
        self.save(senders=[ANNA, BEN])
        # Same names sent back: nothing is lost. A new name replaces the rows.
        self.assertEqual(self.save(signature="Deine Anna, Ben").json()["people"][0]["senders"], [ANNA, BEN])
        plain = [dict(name="Ben", style="vibes", drawing="")]
        self.assertEqual(self.save(signature="Ben").json()["people"][0]["senders"], plain)
        self.assertFalse(Signer.objects.exists())
        # An app left open sends the list it does not know next to its own text.
        self.save(senders=[ANNA, BEN])
        self.assertEqual(self.save(senders=[ANNA, BEN], signature="Ben").json()["people"][0]["senders"], plain)
        self.save(senders=[ANNA, BEN], signature="Deine Anna, Ben")
        Person.objects.filter(pk=self.person.pk).update(signature="Ben")
        self.assertEqual(self.card()["senders"], plain)
        # It clears the text and does not know the rows.
        Person.objects.filter(pk=self.person.pk).update(signature="", message_until=None)
        self.assertEqual(self.card()["senders"], [])
        worker.tick()
        self.assertFalse(Signer.objects.exists())

    def test_change_reaches_an_open_app(self):
        def read(tag=""):
            return self.client.get("/api/state", secure=True, HTTP_IF_NONE_MATCH=tag)
        self.save(senders=[BEN])
        tag = read()["ETag"]
        self.assertEqual(read(tag).status_code, 304)
        Signer.objects.update(style="caveat", drawing="")
        self.assertEqual(read(tag).json()["people"][0]["senders"][0]["style"], "caveat")

    def test_state_needs_no_query_per_card(self):
        post(self.client, "/api/occasions/save", **self.day, senders=[BEN])
        with self.assertNumQueries(5):  # people, their signers, occasions, their signers, years shared
            for person in people_of(self.user):
                senders.rows(person)
                [senders.rows(o) for o in person.occasion_set.all()]

    def test_export_contains_them(self):
        self.save(senders=[BEN])
        person = self.client.get("/api/account/export", secure=True).json()["people"][0]
        self.assertEqual(person["senders"], [BEN])

    def test_database_rules(self):
        fields = dict(position=0, name="Anna", style="caveat")
        occasion = Occasion.objects.create(person=self.person, kind="wedding", day=1, month=1)
        for cards in ({}, dict(person=self.person, occasion=occasion)):
            with self.assertRaises(IntegrityError), transaction.atomic():
                Signer.objects.create(**fields, **cards)
        Signer.objects.create(**fields, person=self.person)
        Signer.objects.create(**fields, occasion=occasion)
        # The previous release deletes people without knowing this table.
        with connection.cursor() as c:
            c.execute("DELETE FROM cards_occasion WHERE id = %s", [occasion.pk])
            c.execute("DELETE FROM cards_person WHERE id = %s", [self.person.pk])
            c.execute("SET CONSTRAINTS ALL IMMEDIATE")
        self.assertFalse(Signer.objects.exists())
