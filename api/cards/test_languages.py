"""Languages of cards, and the names of people and places from all over the world."""
import unicodedata
from datetime import datetime
from importlib import import_module
from unittest.mock import patch
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.contrib.auth.models import User
from django.db import connection, migrations
from django.db.migrations.executor import MigrationExecutor
from django.test import SimpleTestCase, TestCase, TransactionTestCase, override_settings

from . import celebrations, relations, zones
from .calendar import occurrence, token
from .models import Occasion, Person
from .test_own_account import post
from .test_relations import Base


class ZoneTests(SimpleTestCase):
    def test_only_places(self):
        for name in ("Europe/Berlin", "Asia/Tokyo", "Asia/Kolkata", "Pacific/Chatham", "America/Argentina/Ushuaia", "UTC"):
            self.assertEqual(zones.time_zone(name), name)
            ZoneInfo(name)
        # What Chrome calls Kolkata, Kyiv, Buenos Aires and others. The image does not know these names.
        for old, name in zones.RENAMED.items():
            self.assertEqual(zones.time_zone(old), name)
            ZoneInfo(name)
        for name in ("Factory", "posixrules", "localtime", "Mars/Base", "../etc/passwd", "asia/tokyo", "UTC+8", "Berlin"):
            self.assertRaises(ZoneInfoNotFoundError, zones.time_zone, name)
        for name in ("", None, 8, ["UTC"], "x" * 65):
            self.assertRaises(ValueError, zones.time_zone, name)


class LanguageTests(Base, TestCase):
    def test_every_language_is_saved_and_printed(self):
        for language in relations.LANGUAGES:
            p = self.one(self.save(name="王 " + language, language=language, formal=True, **self.today), "王 " + language)
            self.assertEqual(p["language"], language)
            card = post(self.client, "/api/card", link=p["link"]).json()
            self.assertEqual(card.get("language", "de"), language)
            self.assertEqual((card["name"], card["formal"]), ("王 " + language, True))
        with override_settings(ROOT_URLCONF="cards.public_urls"):
            card = post(self.client, "/api/card", link=p["link"]).json()
        self.assertEqual(card["language"], "ko")

    def test_other_values_are_refused(self):
        for language in ("zh-TW", "zh-hant", "ZH", "pt", "", "chinese", None, 1, ["de"]):
            self.save(400, language=language)
        self.assertFalse(Person.objects.exists())

    def test_a_name_or_a_place_never_decides(self):
        for name, zone in (("田中 花子", "Asia/Tokyo"), ("김민준", "Asia/Seoul"), ("王美", "Asia/Shanghai")):
            p = self.one(self.save(name=name, zone=zone), name)
            self.assertEqual((p["language"], p["formal"], p["name"], p["zone"]), ("de", False, name, zone))

    def test_occasions_in_the_languages_they_have_texts_for(self):
        # One person each, there is a limit per person. Their own language does not matter.
        people = {x: self.one(self.save(name=x, language="ja"), x)["id"] for x in relations.LANGUAGES}

        def occasion(kind, language, **more):
            return post(self.client, "/api/occasions/save", person=people[language], kind=kind, language=language, **more)
        t = datetime(2027, 1, 20, 12, tzinfo=ZoneInfo("UTC"))
        with patch("cards.occasions.now", return_value=t), patch("cards.views.now", return_value=t):
            for language in ("zh", "zh-Hant", "ja", "ko"):
                dated = dict(day=20, month=6, label="引っ越し")
                self.assertEqual(occasion("silvester", language).status_code, 200, language)
                self.assertEqual(occasion("custom", language, **dated).status_code, 200, language)
                self.assertEqual(occasion("milestone", language, **dated, year=2027).status_code, 200, language)
                self.assertEqual(occasion("christmas", language).status_code, 400, language)
            # Seollal is not Chinese New Year, and Japan celebrates in January.
            self.assertEqual([occasion("chunjie", x).status_code for x in ("ja", "ko", "zh-Hant")], [400, 400, 200])
            for language in ("fr", "es", "it"):
                self.assertEqual(occasion("custom", language, **dated).status_code, 400, language)
        self.assertEqual(Occasion.objects.filter(language="zh-Hant").count(), 4)
        column = Occasion._meta.get_field("language").max_length
        for kind in celebrations.CELEBRATIONS:
            self.assertLessEqual(max(map(len, celebrations.languages(kind))), column)

    def test_the_same_name_in_two_spellings(self):
        """A Mac writes "ü" as two characters. It is still the same person."""
        self.save(name="Jürgen Müller")
        self.save(409, name=unicodedata.normalize("NFD", "Jürgen Müller"))

    def test_zone_of_a_person_and_a_device(self):
        self.save(400, zone="Factory")
        self.assertEqual(self.one(self.save(zone="Asia/Calcutta"))["zone"], "Asia/Kolkata")
        self.assertEqual(post(self.client, "/api/sync", endpoint="https://push.example/x", zone="Factory").status_code, 400)


class WiderColumnTests(TransactionTestCase):
    def test_cards_survive_and_only_the_column_changes(self):
        """The migration may not touch rows: links and languages stay."""
        steps = import_module("cards.migrations.0030_card_languages").Migration.operations
        self.assertTrue(all(isinstance(step, migrations.AlterField) for step in steps))
        latest = MigrationExecutor(connection).loader.graph.leaf_nodes("cards")
        try:
            owner = User.objects.create_user("absender")
            p = Person.objects.create(owner=owner, name="王美", day=15, month=3, zone="UTC", theme="jade", language="en")
            o = Occasion.objects.create(person=p, kind="chunjie", day=6, month=2, theme="papercut", language="zh")
            t = datetime(2027, 1, 20, 12, tzinfo=ZoneInfo("UTC"))
            link = token(p, occurrence(p, t)[0])
            # The rows are written first: today's models know columns 0029 does not have.
            MigrationExecutor(connection).migrate([("cards", "0029_birthday_voice")])
        finally:
            MigrationExecutor(connection).migrate(latest)
        p.refresh_from_db()
        o.refresh_from_db()
        self.assertEqual((p.language, o.language, token(p, occurrence(p, t)[0])), ("en", "zh", link))
        Person.objects.update(language="zh-Hant")
        p.refresh_from_db()
        self.assertEqual(p.language, "zh-Hant")
