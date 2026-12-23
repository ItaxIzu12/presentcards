"""Operations: health checks, overdue reminders and logs without personal data."""
import io
import logging
from datetime import timedelta
from unittest.mock import Mock, patch

from django.contrib.auth.models import User
from django.db import DatabaseError
from django.test import Client, TestCase

import healthcheck
import worker
from .limit import visitor
from .logs import CONFIG, RequestFormatter
from .models import Bucket, Device, Notice, Person, WorkerState
from .reminders import SENDER_LIMIT
from .test_reliability import ENV, berlin

DUE = berlin(2027, 3, 15, 7)


@patch.dict("os.environ", ENV)
class HealthTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("owner")
        self.person = Person.objects.create(owner=self.user, name="Lena", day=15, month=3,
                                            zone="Europe/Berlin", theme="jade")
        self.device = Device.objects.create(
            owner=self.user, endpoint="https://fcm.googleapis.com/a", keys={"auth": "a", "p256dh": "b"},
            zone="Europe/Berlin", hour=7, mode="local")

    def notice(self, **fields):
        return Notice.objects.create(device=self.device, person=self.person, year=2027, kind="local",
                                     due_at=DUE, **fields)

    def test_heartbeat_age(self):
        self.assertIsNone(healthcheck.worker_age(DUE))
        WorkerState.objects.create(pk=1, beat=DUE)
        self.assertEqual(healthcheck.worker_age(DUE + timedelta(minutes=7)), 420)
        for minutes, healthy in ((4, True), (6, False)):
            with patch("django.utils.timezone.now", return_value=DUE + timedelta(minutes=minutes)):
                self.assertIs(healthcheck.main("worker"), healthy)

    def test_reminder_never_taken_up_is_overdue(self):
        self.assertEqual(healthcheck.overdue(DUE - timedelta(minutes=1)), 0)
        self.assertEqual(healthcheck.overdue(DUE + timedelta(minutes=1)), 0)
        self.assertEqual(healthcheck.overdue(DUE + SENDER_LIMIT), 1)
        with patch("worker.now", return_value=DUE + SENDER_LIMIT), patch("worker.webpush", Mock()):
            worker.tick()
        self.assertEqual(healthcheck.overdue(DUE + timedelta(hours=1)), 0)

    def test_waiting_retry_and_running_attempt_are_not_overdue(self):
        t = DUE + timedelta(hours=2)
        n = self.notice(status="retry", retry_at=t - timedelta(seconds=20))
        self.assertEqual(healthcheck.overdue(t), 0)
        self.assertEqual(healthcheck.overdue(t + SENDER_LIMIT), 1)
        Notice.objects.filter(pk=n.pk).update(status="sending", lease_until=t + timedelta(minutes=1))
        self.assertEqual(healthcheck.overdue(t), 0)
        self.assertEqual(healthcheck.overdue(t + timedelta(minutes=10)), 1)

    def test_report_counts_only(self):
        self.notice(status="failed", error="403")
        report = healthcheck.report(DUE + timedelta(hours=1))
        self.assertEqual(report, dict(workerAge=None, overdue=0, failed=1, expired=0))
        self.assertEqual(healthcheck.report(DUE + timedelta(days=2))["failed"], 0)


class RequestLogTests(TestCase):
    def logged(self, call):
        """What the real 'django' handler of the production settings writes."""
        stream = io.StringIO()
        handler = logging.StreamHandler(stream)
        handler.setFormatter(RequestFormatter())
        logger = logging.getLogger("django")
        logger.addHandler(handler)
        try:
            call(Client(raise_request_exception=False))
        finally:
            logger.removeHandler(handler)
        return stream.getvalue()

    def test_server_error_leaves_a_trace_without_details(self):
        with patch("cards.views.state_data", side_effect=DatabaseError("Key (name)=(Lena) exists")):
            text = self.logged(lambda c: c.get("/api/state", secure=True, HTTP_X_REAL_IP="203.0.113.7"))
        self.assertIn("ERROR django.request GET /api/state 500 DatabaseError at ", text)
        self.assertIn("views.py:", text)
        for secret in ("Lena", "203.0.113.7", "Key"):
            self.assertNotIn(secret, text)

    def test_failed_sign_in_and_odd_paths_name_nobody(self):
        def call(c):
            c.post("/api/login", {"username": "lena", "password": "geheim"}, content_type="application/json", secure=True)
            c.get("/Lena-Muster?q=lena", secure=True)
            c.get("/api/Lena", secure=True)
            c.get("/api/state", secure=True, HTTP_HOST="lena.example")
        text = self.logged(call)
        self.assertIn("POST /api/login 401", text)
        self.assertIn("(other path) 404", text)
        self.assertNotIn("lena", text.lower())
        self.assertNotIn("geheim", text)

    def test_production_settings_use_the_private_format(self):
        from django.conf import settings
        self.assertIs(settings.LOGGING, CONFIG)
        django = CONFIG["loggers"]["django"]
        self.assertEqual((django["handlers"], django["propagate"]), (["request"], False))
        self.assertEqual(logging.getLogger("sealday.worker").getEffectiveLevel(), logging.INFO)


PASSWORD = "Friend-Unique-Long-Passphrase-92!"


@patch("cards.limit.time.time", return_value=1800000010)
class LimitTests(TestCase):
    """Caddy sets X-Real-IP; how it finds the address is tested in test_operations.sh."""

    def setUp(self):
        self.user = User.objects.create_user("friend", password=PASSWORD)

    def sign_in(self, address, username="friend", password="wrong-password"):
        return Client().post("/api/login", {"username": username, "password": password},
                             content_type="application/json", secure=True, HTTP_X_REAL_IP=address)

    def test_a_stranger_cannot_lock_out_other_visitors(self, _):
        codes = [self.sign_in("203.0.113.7", "x").status_code for _ in range(6)]
        self.assertEqual(codes, [401] * 5 + [429])
        self.assertEqual(self.sign_in("198.51.100.1", password=PASSWORD).status_code, 200)

    def test_one_stranger_cannot_lock_an_account(self, _):
        for _ in range(20):
            self.sign_in("203.0.113.7")
        self.assertEqual(self.sign_in("198.51.100.1", password=PASSWORD).status_code, 200)

    def test_guesses_from_many_addresses_count_per_account(self, _):
        codes = [self.sign_in(f"203.0.113.{n}", " Friend" if n % 2 else "friend").status_code for n in range(11)]
        self.assertEqual(codes, [401] * 10 + [429])
        self.assertEqual(self.sign_in("198.51.100.1")["Retry-After"], "50")
        self.assertEqual(self.sign_in("198.51.100.2", "someone-else").status_code, 401)

    def test_unknown_names_are_limited_the_same_way(self, _):
        codes = [self.sign_in(f"203.0.113.{n}", "nobody").status_code for n in range(11)]
        self.assertEqual(codes, [401] * 10 + [429])

    def test_ipv6_visitors_cannot_switch_addresses_within_their_network(self, _):
        codes = [self.sign_in(f"2001:db8:1:2::{n}", "x").status_code for n in range(1, 7)]
        self.assertEqual(codes, [401] * 5 + [429])
        self.assertEqual(self.sign_in("2001:db8:1:3::1", "y").status_code, 401)

    def test_password_confirmations_count_per_account(self, _):
        admin = User.objects.create_superuser("admin", password=PASSWORD)
        for user, path, data, wrong in (
                (self.user, "account/delete", {"currentPassword": "wrong", "confirm": "friend"}, 403),
                (admin, "admin/invite", {"adminPassword": "wrong"}, 403)):
            browser = Client()
            browser.force_login(user)
            codes = [browser.post("/api/" + path, data, content_type="application/json", secure=True,
                                  HTTP_X_REAL_IP=f"203.0.113.{n}").status_code for n in range(6)]
            self.assertEqual(codes, [wrong] * 5 + [429], path)

    def test_counters_hold_no_address_or_name(self, _):
        self.sign_in("203.0.113.7")
        keys = list(Bucket.objects.values_list("key", flat=True))
        self.assertEqual(len(keys), 3)
        self.assertTrue(all(len(k) == 64 for k in keys))

    def test_visitor_addresses(self, _):
        self.assertEqual(visitor("::ffff:203.0.113.7"), "203.0.113.7")
        self.assertEqual(visitor("2001:db8::1"), "2001:db8::/64")
        self.assertEqual(visitor("unknown"), "unknown")
