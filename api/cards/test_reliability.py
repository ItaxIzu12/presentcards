"""Regression tests for reminder delivery (simulated push service).

pywebpush is replaced by a mock in every test: these tests prove what Sealday
hands to the push service and when. They cannot prove that Apple, Google or
Mozilla deliver it, or that a phone shows it; that needs the device checklist
in GERAETETEST.md.
"""
import json
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock, patch
from zoneinfo import ZoneInfo

from django.contrib.auth.models import User
from django.test import Client, TestCase, override_settings
from pywebpush import WebPushException

import worker
from worker import TRANSIT, tick
from .calendar import window
from .models import Device, Notice, Person, WorkerState
from .reminders import LEASE, claim, receipt

BERLIN = ZoneInfo("Europe/Berlin")
ENV = dict(VAPID_PRIVATE="fake", CONTACT="test@example.com")


def berlin(*args):
    return datetime(*args, tzinfo=BERLIN).astimezone(timezone.utc)


def failure(code, retry_after=None):
    response = Mock(status_code=code, headers={"Retry-After": retry_after} if retry_after else {})
    return WebPushException(f"HTTP {code}", response=response)


@patch.dict("os.environ", ENV)
class ReliabilityTests(TestCase):
    def setUp(self):
        self.user = self.client_user = User.objects.create_user("owner")
        self.client.force_login(self.user)
        self.person = Person.objects.create(owner=self.user, name="Lena", day=15, month=3,
                                            zone="Europe/Berlin", theme="jade")
        self.device = self.add_device("a", hour=7)

    def add_device(self, name, hour=7, mode="local", zone="Europe/Berlin", user=None):
        return Device.objects.create(owner=user or self.user, endpoint=f"https://fcm.googleapis.com/{name}",
                                     keys={"auth": "a", "p256dh": "b"}, zone=zone, hour=hour, mode=mode)

    def run_at(self, t, push=None):
        with patch("worker.now", return_value=t), patch("worker.webpush", push or Mock()) as sent:
            tick()
        # The simulated future tick purges today's test session as expired.
        self.client.force_login(self.client_user)
        return sent

    def api(self, op, at, **data):
        with patch("cards.views.now", return_value=at):
            return self.client.post("/api/" + op, {"endpoint": self.device.endpoint, **data},
                                    content_type="application/json", secure=True)

    def settings(self, hour, zone="Europe/Berlin", mode="local"):
        return dict(keys={"auth": "a", "p256dh": "b"}, zone=zone, hour=hour, mode=mode)

    def notice(self, **filters):
        return Notice.objects.get(person=self.person, device=self.device, **filters)

    # 1
    def test_on_time_handover(self):
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 6, 59, 59)).called)
        sent = self.run_at(berlin(2027, 3, 15, 7))
        sent.assert_called_once()
        n = self.notice()
        self.assertEqual((n.status, n.attempts, n.due_at), ("delivered", 1, berlin(2027, 3, 15, 7)))
        self.assertEqual(n.delivered, berlin(2027, 3, 15, 7))
        self.assertIsNone(n.received)  # Handed over is not shown, let alone read.

    # 2
    def test_phone_off_keeps_message_until_card_expires(self):
        sent = self.run_at(berlin(2027, 3, 15, 7))
        kwargs = sent.call_args.kwargs
        end = window(self.person, 2027)[1]
        self.assertEqual(kwargs["ttl"], int((end - berlin(2027, 3, 15, 7)).total_seconds()) - TRANSIT)
        self.assertGreater(kwargs["ttl"], 3600)
        self.assertEqual(kwargs["headers"]["Urgency"], "high")
        self.assertEqual(kwargs["headers"]["Topic"], f"sealday{self.notice().pk}")

    # 3
    def test_server_outage_is_caught_up_and_recorded(self):
        self.run_at(berlin(2027, 3, 15, 6, 30))
        sent = self.run_at(berlin(2027, 3, 15, 9, 15))
        sent.assert_called_once()
        n = self.notice()
        self.assertEqual(n.status, "delivered")
        self.assertEqual((n.delivered - n.due_at).total_seconds(), 2.25 * 3600)
        state = WorkerState.objects.get(pk=1)
        self.assertEqual((state.outages, state.longest_gap), (1, int(2.75 * 3600)))

    # 4
    def test_worker_restart_during_send(self):
        t = berlin(2027, 3, 15, 7)
        Notice.objects.create(device=self.device, person=self.person, year=2027, kind="local",
                              status="sending", lease_until=t + LEASE, due_at=t)
        self.assertFalse(self.run_at(t + timedelta(minutes=1)).called)  # Lease still held.
        sent = self.run_at(t + LEASE)
        sent.assert_called_once()
        self.assertEqual((self.notice().status, self.notice().attempts), ("delivered", 2))

    def test_rows_from_a_previous_release_are_not_resent(self):
        t = berlin(2027, 3, 15, 7)
        Notice.objects.create(device=self.device, person=self.person, year=2027, kind="local",
                              status="sending", delivered=t)
        self.assertFalse(self.run_at(t + timedelta(minutes=5)).called)
        self.assertEqual(self.notice().status, "delivered")

    # 5
    def test_hour_change_before_sending(self):
        self.assertEqual(self.api("device", berlin(2027, 3, 15, 6), endpoint=self.device.endpoint,
                                  **self.settings(10)).status_code, 200)
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 7)).called)
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 9, 59)).called)
        self.run_at(berlin(2027, 3, 15, 10)).assert_called_once()

    # 6
    def test_hour_change_after_sending_sends_nothing_automatically(self):
        self.run_at(berlin(2027, 3, 15, 7))
        for hour in (10, 11):
            self.api("device", berlin(2027, 3, 15, hour - 1), **self.settings(hour))
            self.assertFalse(self.run_at(berlin(2027, 3, 15, hour)).called)
        today = self.api("push-status", berlin(2027, 3, 15, 11)).json()["today"]
        self.assertEqual([row["status"] for row in today], ["delivered"])

    # 7
    def test_explicit_reschedule(self):
        self.run_at(berlin(2027, 3, 15, 7))
        self.api("device", berlin(2027, 3, 15, 9, 30), **self.settings(11))
        result = self.api("push-reschedule", berlin(2027, 3, 15, 9, 30)).json()
        self.assertEqual(result["planned"], 1)
        self.assertEqual(result["today"][0]["status"], "scheduled")
        self.assertEqual(result["today"][0]["dueAt"], berlin(2027, 3, 15, 11).isoformat())
        # A second click while it is planned changes nothing.
        self.assertEqual(self.api("push-reschedule", berlin(2027, 3, 15, 9, 31)).json()["planned"], 0)
        # Another hour change moves the planned reminder with it.
        self.api("device", berlin(2027, 3, 15, 9, 40), **self.settings(12))
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 11)).called)
        sent = self.run_at(berlin(2027, 3, 15, 12))
        sent.assert_called_once()
        self.assertEqual(json.loads(sent.call_args.kwargs["data"])["a"], 1)
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 12, 1)).called)
        # Asking again after the chosen time sends right away.
        self.api("push-reschedule", berlin(2027, 3, 15, 13))
        self.run_at(berlin(2027, 3, 15, 13)).assert_called_once()

    # 8
    def test_many_reminders_due_at_once(self):
        others = [Person.objects.create(owner=self.user, name=f"P{i}", day=15, month=3,
                                        zone="Europe/Berlin", theme="jade") for i in range(3)]
        self.add_device("b", hour=7)
        sent = self.run_at(berlin(2027, 3, 15, 7))
        self.assertEqual(sent.call_count, 8)
        self.assertEqual(Notice.objects.filter(status="delivered").count(), 8)
        self.assertEqual(len({c.kwargs["headers"]["Topic"] for c in sent.call_args_list}), 8)
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 7, 0, 30)).called)
        self.assertEqual(len(others), 3)

    # 9
    def test_parallel_workers_send_once(self):
        t = berlin(2027, 3, 15, 7)
        calls = []

        def push(**kwargs):
            calls.append(kwargs)
            if len(calls) == 1:
                tick()  # A second worker runs while the first one is sending.

        self.run_at(t, Mock(side_effect=push))
        self.assertEqual(len(calls), 1)
        self.assertIsNone(claim(self.device, self.person, 2027, "local", t, t))

    # 10
    def test_temporary_push_service_failures(self):
        t = berlin(2027, 3, 15, 7)
        self.run_at(t, Mock(side_effect=failure(503)))
        n = self.notice()
        self.assertEqual((n.status, n.error, n.retry_at), ("retry", "503", t + timedelta(seconds=30)))
        self.run_at(t + timedelta(seconds=30), Mock(side_effect=failure(429, "600")))
        self.assertEqual(self.notice().retry_at, t + timedelta(seconds=630))
        self.assertFalse(self.run_at(t + timedelta(seconds=600)).called)
        self.run_at(t + timedelta(seconds=630)).assert_called_once()
        self.assertEqual((self.notice().status, self.notice().attempts), ("delivered", 3))

    def test_retry_after_date_rejected_message_and_expired_subscription(self):
        t = berlin(2027, 3, 15, 7)
        later = (t + timedelta(hours=1)).strftime("%a, %d %b %Y %H:%M:%S GMT")
        self.run_at(t, Mock(side_effect=failure(503, later)))
        self.assertEqual(self.notice().retry_at, t + timedelta(hours=1))
        self.run_at(t + timedelta(hours=1), Mock(side_effect=failure(400)))
        self.assertEqual((self.notice().status, self.notice().error), ("failed", "400"))
        self.assertFalse(self.run_at(t + timedelta(hours=2)).called)
        other = Person.objects.create(owner=self.user, name="Max", day=15, month=3,
                                      zone="Europe/Berlin", theme="jade")
        self.run_at(t + timedelta(hours=3), Mock(side_effect=failure(410)))
        self.assertFalse(Device.objects.filter(pk=self.device.pk).exists())
        self.assertEqual(WorkerState.objects.get(pk=1).invalid_subscriptions, 1)
        self.assertFalse(Notice.objects.filter(person=other).exists())

    def test_retries_are_limited(self):
        t = berlin(2027, 3, 15, 7)
        push = Mock(side_effect=TimeoutError)
        for minutes in range(0, 200, 1):
            self.run_at(t + timedelta(minutes=minutes), push)
        self.assertEqual(push.call_count, 6)
        self.assertEqual((self.notice().status, self.notice().error), ("failed", "network"))

    # 11
    def test_time_zone_change(self):
        # The phone travels to New York before the reminder: 7:00 there.
        with patch("cards.views.now", return_value=berlin(2027, 3, 15, 6)):
            self.client.post("/api/sync", {"endpoint": self.device.endpoint, "zone": "America/New_York"},
                             content_type="application/json", secure=True)
        self.assertFalse(self.run_at(berlin(2027, 3, 15, 7)).called)
        ny = datetime(2027, 3, 15, 7, tzinfo=ZoneInfo("America/New_York")).astimezone(timezone.utc)
        self.run_at(ny).assert_called_once()
        # A reminder planned again moves with the next change of zone.
        self.api("push-reschedule", ny + timedelta(minutes=5))
        self.api("device", ny + timedelta(minutes=5), **self.settings(9, zone="America/New_York"))
        self.assertEqual(self.notice().due_at,
                         datetime(2027, 3, 15, 9, tzinfo=ZoneInfo("America/New_York")).astimezone(timezone.utc))

    # 12
    def test_daylight_saving_time(self):
        for day, month, utc_hour in ((28, 3, 5), (31, 10, 6)):
            Notice.objects.all().delete()
            self.person.day, self.person.month = day, month
            self.person.save()
            self.assertFalse(self.run_at(datetime(2027, month, day, utc_hour - 1, 59, tzinfo=timezone.utc)).called)
            sent = self.run_at(datetime(2027, month, day, utc_hour, tzinfo=timezone.utc))
            sent.assert_called_once()
            end = window(self.person, 2027)[1]
            self.assertEqual(sent.call_args.kwargs["ttl"],
                             int((end - datetime(2027, month, day, utc_hour, tzinfo=timezone.utc)).total_seconds()) - TRANSIT)

    def test_new_birthday_date_gets_its_own_reminder(self):
        self.run_at(berlin(2027, 3, 15, 7))
        data = dict(id=self.person.pk, name="Lena", day=20, month=3, zone="Europe/Berlin", theme="jade")
        self.assertEqual(self.api("save", berlin(2027, 3, 16, 12), **data).status_code, 200)
        self.run_at(berlin(2027, 3, 20, 7)).assert_called_once()
        # Saving without a date change keeps the history and sends nothing new.
        self.api("save", berlin(2027, 3, 20, 8), **{**data, "message": "Hallo"})
        self.assertFalse(self.run_at(berlin(2027, 3, 20, 8, 1)).called)

    # 13
    def test_leap_years(self):
        self.person.day, self.person.month = 29, 2
        self.person.save()
        self.run_at(berlin(2027, 2, 28, 7)).assert_called_once()
        self.assertFalse(self.run_at(berlin(2028, 2, 28, 7)).called)
        self.run_at(berlin(2028, 2, 29, 7)).assert_called_once()

    # 14
    def test_card_expiry_at_one_past_midnight(self):
        end = window(self.person, 2027)[1]
        self.assertEqual(end, berlin(2027, 3, 16, 0, 1))
        self.run_at(end - timedelta(minutes=10), Mock(side_effect=failure(503, "3600")))
        self.assertEqual(self.notice().status, "expired")  # The retry would come too late.
        Notice.objects.all().delete()
        self.run_at(end - timedelta(seconds=TRANSIT + 1)).assert_called_once()
        self.assertFalse(self.run_at(end).called)
        self.assertEqual(self.api("push-reschedule", end).json()["planned"], 0)
        self.assertEqual(self.api("push-status", end).json()["today"], [])
        Notice.objects.all().delete()
        Notice.objects.create(device=self.device, person=self.person, year=2027, kind="local",
                              status="retry", retry_at=end - timedelta(seconds=1))
        self.assertFalse(self.run_at(end).called)
        self.assertEqual(self.notice().status, "expired")

    # 15
    def test_accounts_are_separated(self):
        self.run_at(berlin(2027, 3, 15, 7))
        stranger = self.client_user = User.objects.create_user("stranger")
        self.client.force_login(stranger)
        status = self.api("push-status", berlin(2027, 3, 15, 8)).json()
        self.assertEqual((status["active"], status["today"]), (False, []))
        self.assertEqual(self.api("push-reschedule", berlin(2027, 3, 15, 8)).status_code, 404)
        self.assertEqual(self.notice().status, "delivered")
        # Overview summaries only cover the account's own people.
        with patch("cards.views.now", return_value=berlin(2027, 3, 15, 8)):
            self.assertEqual(self.client.get("/api/state", secure=True).json()["people"], [])
            self.client.force_login(self.user)
            person = self.client.get("/api/state", secure=True).json()["people"][0]
        self.assertEqual(person["reminder"]["status"], "delivered")
        # Diagnostics are for the statistics owner only.
        self.client.force_login(stranger)
        self.assertEqual(self.client.get("/api/admin/statistics", secure=True).status_code, 403)

    def test_reschedule_requires_csrf_and_login(self):
        guest = Client(enforce_csrf_checks=True)
        guest.force_login(self.user)
        self.assertEqual(guest.post("/api/push-reschedule", {"endpoint": self.device.endpoint},
                                    content_type="application/json", secure=True).status_code, 403)
        self.client.logout()
        self.assertEqual(self.api("push-reschedule", berlin(2027, 3, 15, 8)).status_code, 401)

    def test_receipt_is_signed_and_only_records_a_time(self):
        self.run_at(berlin(2027, 3, 15, 7))
        n = self.notice()
        guest = Client(enforce_csrf_checks=True)  # The service worker sends no cookie.
        post = lambda value: guest.post("/api/push-receipt", {"r": value},
                                        content_type="application/json", secure=True)
        self.assertEqual(post(f"{n.pk}.{'0' * 32}").status_code, 404)
        self.assertEqual(post("not-a-token").status_code, 404)
        self.assertIsNone(self.notice().received)
        with patch("cards.views.now", return_value=berlin(2027, 3, 15, 9, 1)):
            self.assertEqual(post(receipt(n)).status_code, 200)
        with patch("cards.views.now", return_value=berlin(2027, 3, 15, 9, 5)):
            post(receipt(n))
        self.assertEqual(self.notice().received, berlin(2027, 3, 15, 9, 1))
        # A reminder planned again waits for its own confirmation.
        self.api("push-reschedule", berlin(2027, 3, 15, 9, 30))
        self.assertIsNone(self.notice().received)
        self.run_at(berlin(2027, 3, 15, 9, 30))
        # A late confirmation of the first push does not count for the second.
        self.assertEqual(post(receipt(n)).status_code, 404)
        self.assertIsNone(self.notice().received)
        with patch("cards.views.now", return_value=berlin(2027, 3, 15, 9, 31)):
            post(receipt(self.notice()))
        row = self.api("push-status", berlin(2027, 3, 15, 10)).json()["today"][0]
        self.assertEqual(row["receivedAt"], berlin(2027, 3, 15, 9, 31).isoformat())
        self.assertFalse({"endpoint", "keys"} & set(row))

    def test_failed_reminder_shows_in_overview(self):
        self.run_at(berlin(2027, 3, 15, 7), Mock(side_effect=failure(403)))
        with patch("cards.views.now", return_value=berlin(2027, 3, 15, 8)):
            person = self.client.get("/api/state", secure=True).json()["people"][0]
        self.assertEqual(person["reminder"], {"status": "failed", "at": None})

    def test_smart_second_reminder_and_planned_status(self):
        Device.objects.all().delete()
        self.device = self.add_device("smart", hour=7, mode="smart", zone="Asia/Shanghai")
        today = self.api("push-status", berlin(2027, 3, 15, 0, 30)).json()["today"]
        self.assertEqual([(r["kind"], r["status"]) for r in today], [("local", "due"), ("recipient", "planned")])
        self.run_at(berlin(2027, 3, 15, 0, 30))
        self.run_at(berlin(2027, 3, 15, 8)).assert_called_once()
        self.assertEqual(Notice.objects.filter(status="delivered").count(), 2)


# 16
@override_settings(
    ROOT_URLCONF="cards.public_urls",
    MIDDLEWARE=[
        "django.middleware.security.SecurityMiddleware",
        "cards.limit.Limit",
        "django.middleware.csrf.CsrfViewMiddleware",
        "django.middleware.clickjacking.XFrameOptionsMiddleware",
    ],
    CSRF_COOKIE_NAME="presentcards_public_csrf",
    RATE_LIMIT_NAMESPACE="public-cards:",
)
class PublicApiSeparationTests(TestCase):
    def test_reminder_routes_do_not_exist_on_the_public_api(self):
        for path in ("/api/push-status", "/api/push-reschedule", "/api/push-receipt",
                     "/api/push-test", "/api/admin/statistics", "/api/state"):
            for method in ("get", "post"):
                response = getattr(self.client, method)(path, secure=True)
                self.assertEqual(response.status_code, 404, (path, method))


class WorkerModuleTests(TestCase):
    def test_tick_survives_without_people(self):
        with patch("worker.now", return_value=datetime(2027, 1, 1, tzinfo=timezone.utc)):
            worker.tick(starting=True)
        self.assertIsNotNone(WorkerState.objects.get(pk=1).started)
