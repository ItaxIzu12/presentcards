"""Edge cases of reminder delivery: duplicates, losses, clocks and time zones.

As in test_reliability.py the push service is simulated; TransportTests uses
the real library against a local server. These tests prove
what Sealday hands over and when, not that a phone shows it.
"""
import base64
import json
import threading
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest.mock import Mock, patch
from zoneinfo import ZoneInfo, available_timezones

import http_ece
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from django.contrib.auth.models import User
from django.db import connection
from django.test import Client, TestCase, TransactionTestCase

import worker
from .calendar import window
from .models import Device, Notice, Person, WorkerState
from .reminders import LEASE, plan, receipt
from .statistics import delivery
from .test_reliability import ENV, berlin, failure


class Clock:
    """A clock that only moves when a test moves it."""
    def __init__(self, t):
        self.t = t

    def __call__(self):
        return self.t

    def add(self, **kwargs):
        self.t += timedelta(**kwargs)


@patch.dict("os.environ", ENV)
class DeliveryTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("owner")
        self.person = self.add_person("Lena")
        self.device = self.add_device("a")

    def add_person(self, name, zone="Europe/Berlin", day=15, month=3):
        return Person.objects.create(owner=self.user, name=name, day=day, month=month, zone=zone, theme="jade")

    def add_device(self, name, hour=7, mode="local", zone="Europe/Berlin"):
        return Device.objects.create(owner=self.user, endpoint=f"https://fcm.googleapis.com/{name}",
                                     keys={"auth": "secret-auth", "p256dh": "secret-key"},
                                     zone=zone, hour=hour, mode=mode)

    def run_at(self, t, push=None):
        clock = t if isinstance(t, Clock) else Clock(t)
        with patch("worker.now", clock), patch("worker.webpush", push or Mock()) as sent:
            worker.tick()
        return sent

    def run_between(self, start, end, minutes=30):
        """Times of every push while the worker runs from start to end."""
        times = []
        while start < end:
            times += [start] * self.run_at(start).call_count
            start += timedelta(minutes=minutes)
        return times

    def api(self, op, at, **data):
        self.client.force_login(self.user)
        with patch("cards.views.now", return_value=at):
            response = self.client.post("/api/" + op, {"endpoint": self.device.endpoint, **data},
                                        content_type="application/json", secure=True)
        self.assertEqual(response.status_code, 200, op)
        return response.json()

    def save_device(self, at, hour=7, mode="local", zone="Europe/Berlin"):
        return self.api("device", at, keys={"auth": "a", "p256dh": "b"}, zone=zone, hour=hour, mode=mode)

    def save_person(self, at, **changes):
        return self.api("save", at, **{**dict(id=self.person.pk, name="Lena", day=15, month=3,
                                              zone="Europe/Berlin", theme="jade"), **changes})

    def notice(self, **filters):
        return Notice.objects.get(**filters)

    # Expiry

    def test_ttl_never_reaches_past_the_card(self):
        end = window(self.person, 2027)[1]
        for left in (86000, 3600, 60, 21):
            Notice.objects.all().delete()
            Device.objects.update(hour=0)
            sent = self.run_at(end - timedelta(seconds=left))
            ttl = sent.call_args.kwargs["ttl"]
            # Even if the service accepts it only after both timeouts.
            self.assertLessEqual(ttl + 20, left)
            self.assertGreaterEqual(ttl, 1)  # Apple rejects zero.
            self.assertEqual(json.loads(sent.call_args.kwargs["data"])["x"], int(end.timestamp()))
        for left in (20, 1, 0):
            Notice.objects.all().delete()
            self.assertFalse(self.run_at(end - timedelta(seconds=left)).called)

    def test_card_expiring_during_a_tick_is_not_sent(self):
        end = window(self.person, 2027)[1]
        self.add_person("Max")
        clock = Clock(end - timedelta(seconds=25))
        sent = self.run_at(clock, Mock(side_effect=lambda **k: clock.add(seconds=10)))
        self.assertEqual(sent.call_count, 1)

    # Clock of a long tick

    def test_slow_push_service_does_not_age_leases_retries_or_heartbeat(self):
        for i in range(19):
            self.add_person(f"P{i}")
        clock = Clock(berlin(2027, 3, 15, 7))
        leases = []

        def slow(**kwargs):
            leases.append(Notice.objects.get(status="sending").lease_until - clock.t)
            clock.add(seconds=10)
            raise TimeoutError

        self.run_at(clock, Mock(side_effect=slow))
        self.assertEqual(leases, [LEASE] * 20)
        last = Notice.objects.order_by("-pk").first()
        self.assertEqual(last.retry_at, clock.t + timedelta(seconds=30))
        self.assertLess(clock.t - WorkerState.objects.get(pk=1).beat, timedelta(seconds=40))
        clock.add(seconds=30)
        self.run_at(clock)
        self.assertEqual(WorkerState.objects.get(pk=1).outages, 0)

    def test_settings_changed_during_a_tick_count(self):
        self.add_person("Max")
        for change in (lambda: Device.objects.update(hour=20), lambda: Device.objects.all().delete(),
                       lambda: Person.objects.filter(name="Max").delete(),
                       lambda: User.objects.update(is_active=False)):
            Notice.objects.all().delete()
            sent = self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=lambda **k: change()))
            self.assertEqual(sent.call_count, 1)
            User.objects.update(is_active=True)
            Device.objects.all().delete()
            self.device = self.add_device("a")
            if not Person.objects.filter(name="Max").exists():
                self.add_person("Max")

    # Nothing sent twice by accident

    def test_mode_change_after_handover_sends_nothing(self):
        self.run_at(berlin(2027, 3, 15, 7))
        for mode in ("recipient", "smart", "local"):
            self.save_device(berlin(2027, 3, 15, 10), mode=mode)
            self.assertFalse(self.run_at(berlin(2027, 3, 15, 10, 1)).called, mode)
            today = self.api("push-status", berlin(2027, 3, 15, 10, 2))["today"]
            self.assertEqual([r["status"] for r in today], ["delivered"], mode)
        # Asking for it explicitly still works under the new rule.
        self.save_device(berlin(2027, 3, 15, 11), mode="recipient")
        self.assertEqual(self.api("push-reschedule", berlin(2027, 3, 15, 11))["planned"], 1)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 11, 1)).call_count, 1)

    def test_second_reminder_of_the_smart_mode_still_comes(self):
        self.save_device(berlin(2027, 3, 15, 0), mode="smart", zone="Asia/Shanghai", hour=8)
        times = self.run_between(berlin(2027, 3, 14, 12), berlin(2027, 3, 16, 12))
        self.assertEqual(times, [berlin(2027, 3, 15, 1), berlin(2027, 3, 15, 8)])

    def test_correcting_only_the_time_zone_sends_nothing_again(self):
        self.run_at(berlin(2027, 3, 15, 7))
        self.save_person(berlin(2027, 3, 15, 9), zone="Europe/London")
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 9, 1)).called)
        self.assertEqual(self.notice().status, "delivered")

    def test_correcting_the_time_zone_revives_a_failed_reminder(self):
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=failure(400)))
        self.save_person(berlin(2027, 3, 15, 9), zone="Europe/London")
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 9, 1)).call_count, 1)

    def test_confirmation_without_an_answer_stops_the_retry(self):
        # The push service took the message but its answer never arrived.
        t = berlin(2027, 3, 15, 7)

        def push(**kwargs):
            with patch("cards.views.now", return_value=t):
                response = Client().post("/api/push-receipt", {"r": json.loads(kwargs["data"])["r"]},
                                         content_type="application/json", secure=True)
            self.assertEqual(response.status_code, 200)
            raise TimeoutError

        self.run_at(t, Mock(side_effect=push))
        n = self.notice()
        self.assertEqual((n.status, n.delivered, n.received), ("delivered", t, t))
        self.assertFalse(self.run_at(t + timedelta(minutes=5)).called)

    def test_late_confirmation_does_not_cancel_a_planned_reminder(self):
        self.run_at(berlin(2027, 3, 15, 7))
        old = receipt(self.notice())
        self.save_device(berlin(2027, 3, 15, 9), hour=11)
        self.api("push-reschedule", berlin(2027, 3, 15, 9))
        response = Client().post("/api/push-receipt", {"r": old}, content_type="application/json", secure=True)
        self.assertEqual(response.status_code, 404)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 11)).call_count, 1)

    # Nothing lost unnoticed

    def test_reminder_asked_for_again_survives_a_crash(self):
        self.run_at(berlin(2027, 3, 15, 7))
        self.api("push-reschedule", berlin(2027, 3, 15, 9))
        with self.assertRaises(SystemExit):
            self.run_at(berlin(2027, 3, 15, 9), Mock(side_effect=SystemExit))
        self.assertEqual(self.notice().status, "sending")
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 9, 3)).call_count, 1)
        self.assertEqual(self.notice().status, "delivered")

    def test_outage_beyond_the_card_leaves_a_trace(self):
        self.run_at(berlin(2027, 3, 14, 12))
        self.assertFalse(self.run_at(berlin(2027, 3, 17, 12)).called)
        n = self.notice()
        self.assertEqual((n.status, n.error, n.attempts), ("expired", "outage", 0))
        status = self.api("push-status", berlin(2027, 3, 17, 13))
        self.assertEqual(status["missed"], [{"person": self.person.pk, "date": "2027-03-15"}])
        self.assertEqual(self.api("push-status", berlin(2027, 3, 25))["missed"], [])
        # Only reminders that fell into the outage, each once.
        self.run_at(berlin(2027, 3, 19, 12))
        self.assertEqual(Notice.objects.count(), 1)

    def test_outage_over_new_year(self):
        Person.objects.all().delete()
        self.add_person("Silvester", day=31, month=12)
        self.add_person("Neujahr", day=1, month=1)
        self.run_at(berlin(2027, 12, 30, 12))
        self.assertFalse(self.run_at(berlin(2028, 1, 3, 12)).called)
        self.assertEqual(set(Notice.objects.values_list("person__name", "year", "status")),
                         {("Silvester", 2027, "expired"), ("Neujahr", 2028, "expired")})

    def test_crash_right_after_the_heartbeat_leaves_a_trace(self):
        # The tick at 7:00 wrote its heartbeat, then the server went down.
        with patch("worker.candidates", side_effect=SystemExit), self.assertRaises(SystemExit):
            self.run_at(berlin(2027, 3, 15, 7))
        self.assertFalse(self.run_at(berlin(2027, 3, 16, 12)).called)
        self.assertEqual((self.notice().status, self.notice().error), ("expired", "outage"))

    def test_tracing_an_outage_never_blocks_sending(self):
        self.run_at(berlin(2027, 3, 14, 12))
        with patch("worker.nearby", side_effect=[RuntimeError, Person.objects.all()]):
            self.assertEqual(self.run_at(berlin(2027, 3, 15, 7)).call_count, 1)

    def test_missed_never_lists_someone_already_reminded(self):
        after = berlin(2027, 3, 16, 12)
        # The repeat that was asked for failed, the first one had gone out.
        self.run_at(berlin(2027, 3, 15, 7))
        self.api("push-reschedule", berlin(2027, 3, 15, 9))
        self.run_at(berlin(2027, 3, 15, 9), Mock(side_effect=failure(400)))
        self.assertEqual(self.notice().status, "failed")
        self.assertEqual(self.api("push-status", after)["missed"], [])
        # Failed under one rule, sent under the other.
        Notice.objects.all().delete()
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=failure(400)))
        self.save_device(berlin(2027, 3, 15, 8), mode="recipient")
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 8)).call_count, 1)
        self.assertEqual(self.api("push-status", after)["missed"], [])

    def test_missed_lists_a_person_once(self):
        for kind in ("local", "recipient"):
            Notice.objects.create(device=self.device, person=self.person, year=2027, kind=kind,
                                  status="failed", due_at=berlin(2027, 3, 15, 7))
        self.assertEqual(len(self.api("push-status", berlin(2027, 3, 16, 12))["missed"]), 1)

    def test_one_unreadable_record_does_not_stop_the_others(self):
        self.add_person("Kaputt", zone="Old/Gone")
        self.add_person("Max")
        broken = self.add_device("b", zone="Old/Gone")
        Notice.objects.create(device=broken, person=Person.objects.get(name="Kaputt"), year=2027,
                              kind="local", status="retry")
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 7)).call_count, 2)
        with patch("worker.claim", side_effect=[RuntimeError, None]) as claimed:
            Notice.objects.all().delete()
            self.run_at(berlin(2027, 3, 15, 7, 1))
        self.assertEqual(claimed.call_count, 2)

    def test_status_tells_when_the_worker_is_down(self):
        self.assertTrue(self.api("push-status", berlin(2027, 3, 15, 7))["senderDown"])
        self.run_at(berlin(2027, 3, 15, 7))
        self.assertFalse(self.api("push-status", berlin(2027, 3, 15, 7, 1))["senderDown"])
        self.assertTrue(self.api("push-status", berlin(2027, 3, 15, 7, 10))["senderDown"])

    def test_app_learns_that_its_subscription_is_gone(self):
        t = berlin(2027, 3, 15, 7)
        self.assertTrue(self.api("sync", t, zone="Europe/Berlin")["pushActive"])
        self.run_at(t, Mock(side_effect=failure(410)))
        self.assertFalse(self.api("sync", t, zone="Europe/Berlin")["pushActive"])

    def test_one_dead_subscription_does_not_affect_other_devices(self):
        self.add_device("b")
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=[failure(404), None]))
        self.assertEqual(list(Device.objects.values_list("endpoint", flat=True)),
                         ["https://fcm.googleapis.com/b"])
        self.assertEqual(self.notice().status, "delivered")

    # Changed times

    def test_new_hour_moves_a_waiting_retry(self):
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=failure(503)))
        self.save_device(berlin(2027, 3, 15, 7, 0, 5), hour=10)
        row = self.api("push-status", berlin(2027, 3, 15, 7, 1))["today"][0]
        self.assertEqual((row["status"], row["dueAt"]), ("scheduled", berlin(2027, 3, 15, 10).isoformat()))
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 7, 5)).called)
        self.assertEqual(self.run_at(berlin(2027, 3, 15, 10)).call_count, 1)

    def test_earlier_hour_keeps_a_waiting_retry(self):
        t = berlin(2027, 3, 15, 7)
        self.run_at(t, Mock(side_effect=failure(503)))
        self.save_device(t + timedelta(seconds=5), hour=6)
        self.assertEqual(self.notice().retry_at, t + timedelta(seconds=30))

    def test_mode_change_replaces_an_open_reminder(self):
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=failure(503)))
        self.save_device(berlin(2027, 3, 15, 7, 0, 5), mode="recipient")
        times = self.run_between(berlin(2027, 3, 15, 7, 1), berlin(2027, 3, 16, 1), 10)
        self.assertEqual(len(times), 1)

    # Time zones

    def test_card_that_ends_before_the_chosen_hour(self):
        # In Shanghai the card ends at 17:01 Berlin time, before 20:00.
        self.person.zone = "Asia/Shanghai"
        self.person.save()
        for mode, expected in (("local", [berlin(2027, 3, 14, 20)]),
                               ("smart", [berlin(2027, 3, 14, 20), berlin(2027, 3, 15, 1)])):
            Device.objects.all().delete()
            self.device = self.add_device(mode, hour=20, mode=mode)
            status = self.api("push-status", berlin(2027, 3, 14, 18))
            self.assertEqual(status["next"]["at"], berlin(2027, 3, 14, 20).isoformat())
            times = self.run_between(berlin(2027, 3, 13, 12), berlin(2027, 3, 16, 12))
            self.assertEqual(times, expected, mode)

    def test_farthest_zones_are_found_by_the_worker(self):
        for theirs, mine in (("Pacific/Kiritimati", "Etc/GMT+12"), ("Etc/GMT+12", "Pacific/Kiritimati")):
            for hour in (0, 12, 23):
                Notice.objects.all().delete()
                Person.objects.update(zone=theirs, day=1, month=1)
                Device.objects.update(zone=mine, hour=hour)
                times = self.run_between(datetime(2027, 12, 29, tzinfo=timezone.utc),
                                         datetime(2028, 1, 4, tzinfo=timezone.utc), 60)
                self.assertEqual(len(times), 1, (theirs, mine, hour))

    def test_every_zone_and_hour_gets_exactly_one_main_reminder(self):
        zones = ["Pacific/Kiritimati", "Pacific/Auckland", "Asia/Tokyo", "Asia/Kathmandu", "Europe/Berlin",
                 "UTC", "America/St_Johns", "America/New_York", "Pacific/Honolulu", "Etc/GMT+12"]
        self.assertLessEqual(set(zones), available_timezones())
        for theirs in zones:
            p = Person(name="X", day=15, month=3, zone=theirs)
            start, end = window(p, 2027)
            for mine in zones:
                for hour in range(24):
                    for mode in ("local", "recipient", "smart"):
                        d = Device(zone=mine, hour=hour, mode=mode)
                        mains = [due for y, _, due, e, until in plan(d, p, start - timedelta(days=2))
                                 if y == 2027 and until is None]
                        self.assertEqual(len(mains), 1)
                        self.assertLess(mains[0], end, (theirs, mine, hour, mode))
                        if mode != "recipient":
                            self.assertEqual(mains[0].astimezone(ZoneInfo(mine)).hour, hour)

    def test_missing_and_repeated_hours(self):
        # 02:00 does not exist on 28 March 2027 and happens twice on 31 October.
        Device.objects.update(hour=2)
        for month, day, utc_hour in ((3, 28, 1), (10, 31, 0)):
            Notice.objects.all().delete()
            Person.objects.update(day=day, month=month)
            times = self.run_between(datetime(2027, month, day, tzinfo=timezone.utc) - timedelta(hours=3),
                                     datetime(2027, month, day, 12, tzinfo=timezone.utc))
            self.assertEqual(times, [datetime(2027, month, day, utc_hour, tzinfo=timezone.utc)])

    def test_next_reminder_uses_the_worker_rules(self):
        self.add_person("Shanghai", zone="Asia/Shanghai", day=20)
        self.save_device(berlin(2027, 3, 15, 6), hour=7, mode="recipient")
        status = self.api("push-status", berlin(2027, 3, 15, 6))
        self.assertEqual(status["next"], {"person": self.person.pk, "kind": "recipient",
                                          "at": berlin(2027, 3, 15, 7).isoformat()})
        self.run_at(berlin(2027, 3, 15, 7))
        status = self.api("push-status", berlin(2027, 3, 15, 8))
        self.assertEqual(status["next"]["at"], berlin(2027, 3, 20, 0).isoformat())

    def test_new_fields_and_actions_stay_within_the_account(self):
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=failure(400)))
        self.user = User.objects.create_user("stranger")
        t = berlin(2027, 3, 16, 12)
        status = self.api("push-status", t)
        self.assertEqual((status["active"], status["next"], status["missed"]), (False, None, []))
        self.assertFalse(self.api("sync", t, zone="Asia/Tokyo")["pushActive"])
        self.device.refresh_from_db()
        self.assertEqual(self.device.zone, "Europe/Berlin")

    def test_reminder_planned_again_does_not_distort_the_delay(self):
        with patch("cards.statistics.now", return_value=berlin(2027, 3, 15, 10)):
            self.run_at(berlin(2027, 3, 15, 7, 10))
            self.assertEqual(delivery()["maxDelay"], 600)
            self.save_device(berlin(2027, 3, 15, 9), hour=11)
            self.api("push-reschedule", berlin(2027, 3, 15, 9))
            self.assertEqual((delivery()["medianDelay"], delivery()["pending"]), (None, 1))

    # Privacy

    def test_logs_hold_no_personal_data(self):
        Device.objects.update(keys={"auth": "secret-auth", "p256dh": "secret-key", "showName": True})
        self.add_person("Kaputt", zone="Old/Gone")
        leak = f"Lena {self.device.endpoint} secret-auth"
        t = berlin(2027, 3, 15, 7)
        with self.assertLogs(level="DEBUG") as logs:
            self.run_at(t - timedelta(days=3))
            for i, push in enumerate((failure(503), OSError(leak), ValueError(leak), None)):
                self.run_at(t + timedelta(hours=2 * i), Mock(side_effect=push))
            Notice.objects.all().delete()
            with patch("worker.claim", side_effect=RuntimeError(leak)):
                self.run_at(t + timedelta(hours=9))
            self.run_at(t + timedelta(hours=10), Mock(side_effect=failure(410)))
        text = "\n".join(logs.output)
        self.assertIn("push handed over", text)
        self.assertIn("reminder failed", text)
        for secret in ("Lena", "Kaputt", "googleapis", "secret", "Old/Gone"):
            self.assertNotIn(secret, text)


class TransportTests(TestCase):
    """The real pywebpush against a local HTTP server standing in for the push service."""

    def setUp(self):
        self.answers, self.requests = [], []
        test = self

        class PushService(BaseHTTPRequestHandler):
            def do_POST(self):
                body = self.rfile.read(int(self.headers["Content-Length"]))
                test.requests.append((dict(self.headers), body))
                code, headers = test.answers.pop(0)
                self.send_response(code)
                for name, value in headers.items():
                    self.send_header(name, value)
                self.send_header("Content-Length", "0")
                self.end_headers()

            def log_message(self, *args):
                pass

        self.server = HTTPServer(("127.0.0.1", 0), PushService)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.key = ec.generate_private_key(ec.SECP256R1())
        self.auth = b"0123456789abcdef"
        point = self.key.public_key().public_bytes(
            serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
        vapid = ec.generate_private_key(ec.SECP256R1()).private_numbers().private_value.to_bytes(32, "big")
        self.env = dict(VAPID_PRIVATE=self.b64(vapid), CONTACT="test@example.com")
        user = User.objects.create_user("owner")
        self.person = Person.objects.create(owner=user, name="Lena", day=15, month=3,
                                            zone="Europe/Berlin", theme="jade")
        self.device = Device.objects.create(
            owner=user, endpoint=f"http://127.0.0.1:{self.server.server_port}/device",
            keys={"auth": self.b64(self.auth), "p256dh": self.b64(point), "showName": True},
            zone="Europe/Berlin", hour=7, mode="local")

    @staticmethod
    def b64(value):
        return base64.urlsafe_b64encode(value).rstrip(b"=").decode()

    def tick(self, t):
        with patch.dict("os.environ", self.env), patch("worker.now", return_value=t):
            worker.tick()

    def test_encrypted_message_headers_and_answers(self):
        t = berlin(2027, 3, 15, 7)
        self.answers = [(503, {"Retry-After": "60"}), (201, {})]
        self.tick(t)
        self.assertEqual(Notice.objects.get().retry_at, t + timedelta(seconds=60))
        self.tick(t + timedelta(seconds=60))
        n = Notice.objects.get()
        self.assertEqual((n.status, n.attempts), ("delivered", 2))
        headers, body = self.requests[1]
        headers = {k.lower(): v for k, v in headers.items()}
        end = window(self.person, 2027)[1]
        self.assertEqual(int(headers["ttl"]), int((end - t).total_seconds()) - 60 - worker.TRANSIT)
        self.assertEqual((headers["urgency"], headers["topic"]), ("high", f"sealday{n.pk}"))
        self.assertLessEqual(len(headers["topic"]), 32)
        self.assertTrue(headers["authorization"].startswith("vapid "))
        self.assertNotIn(b"Lena", body)
        text = http_ece.decrypt(body, private_key=self.key, auth_secret=self.auth, version="aes128gcm")
        self.assertEqual(json.loads(text), {"id": str(self.person.pk), "y": 2027, "k": "local",
                                            "r": receipt(n), "x": int(end.timestamp()), "name": "Lena"})

    def test_gone_subscription_and_unreachable_service(self):
        self.answers = [(410, {})]
        self.tick(berlin(2027, 3, 15, 7))
        self.assertFalse(Device.objects.exists())
        self.device.pk = None
        self.device.endpoint = "http://127.0.0.1:1/closed"
        self.device.save()
        self.tick(berlin(2027, 3, 15, 7, 1))
        self.assertEqual((Notice.objects.get().status, Notice.objects.get().error), ("retry", "network"))


@patch.dict("os.environ", ENV)
class ParallelWorkerTests(TransactionTestCase):
    def test_real_parallel_workers_send_each_reminder_once(self):
        user = User.objects.create_user("owner")
        for i in range(12):
            Person.objects.create(owner=user, name=f"P{i}", day=15, month=3, zone="Europe/Berlin", theme="jade")
        for i in range(2):
            Device.objects.create(owner=user, endpoint=f"https://fcm.googleapis.com/{i}", keys={},
                                  zone="Europe/Berlin", hour=7, mode="local")
        topics, errors, barrier = [], [], threading.Barrier(4)

        def run():
            try:
                barrier.wait(10)
                worker.tick()
            except Exception as e:
                errors.append(e)
            finally:
                connection.close()

        with patch("worker.now", return_value=berlin(2027, 3, 15, 7)), \
                patch("worker.webpush", side_effect=lambda **k: topics.append(k["headers"]["Topic"])):
            threads = [threading.Thread(target=run) for _ in range(4)]
            for thread in threads:
                thread.start()
            for thread in threads:
                thread.join(60)
        self.assertEqual(errors, [])
        self.assertEqual((len(topics), len(set(topics))), (24, 24))
        self.assertEqual(Notice.objects.filter(status="delivered", attempts=1).count(), 24)
