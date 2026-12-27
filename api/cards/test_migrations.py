"""Migration 0008 on a database with real rows: nothing is lost or resent."""
from datetime import datetime, timezone
from unittest.mock import patch

from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase

import worker
from .models import Notice, Person, Device
from .calendar import token

T = datetime(2027, 3, 15, 6, tzinfo=timezone.utc)


class NoticeLifecycleMigrationTests(TransactionTestCase):
    def migrate(self, name):
        executor = MigrationExecutor(connection)
        executor.migrate([("cards", name)])
        return MigrationExecutor(connection).loader.project_state([("cards", name)]).apps

    def tearDown(self):
        self.latest()

    def latest(self):
        executor = MigrationExecutor(connection)
        executor.migrate(executor.loader.graph.leaf_nodes())

    def test_existing_rows_survive_and_are_classified(self):
        old = self.migrate("0007_phase_one")
        user = old.get_model("auth", "User").objects.create(username="owner")
        person = old.get_model("cards", "Person").objects.create(
            owner=user, name="Lena", day=15, month=3, zone="Europe/Berlin", theme="jade", message="Hallo")
        devices = [old.get_model("cards", "Device").objects.create(
            owner=user, endpoint=f"https://fcm.googleapis.com/{i}", keys={}, zone="Europe/Berlin",
            hour=7, mode="local") for i in range(3)]
        rows = old.get_model("cards", "Notice").objects
        common = dict(person=person, year=2027, kind="local")
        rows.create(device=devices[0], delivered=T, **common)
        rows.create(device=devices[1], retry_at=T, attempts=2, **common)
        rows.create(device=devices[2], **common)
        link = token(person, 2027)

        self.migrate("0008_notice_lifecycle")
        self.assertEqual(list(Notice.objects.order_by("device_id").values_list("status", "attempts", "delivered")),
                         [("delivered", 1, T), ("retry", 2, None), ("failed", 1, None)])
        kept = Person.objects.defer("signature", "language", "formal").get()  # later columns
        self.assertEqual((kept.message, Device.objects.count()), ("Hallo", 3))
        self.assertEqual(token(kept, 2027), link)
        # The worker of today needs the tables of today.
        self.latest()
        with patch.dict("os.environ", VAPID_PRIVATE="x", CONTACT="x"), \
                patch("worker.now", return_value=T), patch("worker.webpush") as push:
            worker.tick()
        self.assertEqual(push.call_count, 1)  # Only the one that was waiting.

        # After a rollback the previous release writes rows without the new columns.
        Notice.objects.all().delete()
        with connection.cursor() as c:
            c.execute("INSERT INTO cards_notice (attempts, device_id, person_id, year, kind, delivered)"
                      " VALUES (1, %s, %s, 2027, 'local', %s)", [devices[0].pk, person.pk, T])
        with patch("worker.now", return_value=T), patch("worker.webpush"), \
                patch.dict("os.environ", VAPID_PRIVATE="x", CONTACT="x"):
            worker.tick()
        row = Notice.objects.get(device_id=devices[0].pk)
        self.assertEqual((row.status, row.attempts, row.delivered), ("delivered", 1, T))
