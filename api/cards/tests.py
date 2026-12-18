from django.utils.timezone import now
from datetime import datetime, timezone, timedelta
from unittest.mock import patch
from django.test import TestCase, Client
from django.contrib.auth.models import User
from .models import Person, Device
from .calendar import window, token
from worker import due, tick


class Tests(TestCase):
    def setUp(self):
        self.u = User.objects.create_user("test")
        self.client.force_login(self.u)
        self.data = dict(name="A", month=3, day=15, zone="Europe/Berlin", theme="sage")
        self.p = Person.objects.create(owner=self.u, **self.data)
        self.d = Device.objects.create(
            owner=self.u,
            zone="Asia/Shanghai",
            mode="smart",
            endpoint="https://web.push.apple.com/test",
            keys={},
        )

    def post(self, op, **d):
        return self.client.post(
            "/api/" + op, d, content_type="application/json", secure=True
        )

    def test_invalid(self):
        for k, v in [("month", 2), ("zone", "invalid"), ("day", False)]:
            d = {**self.data, "day": 31, k: v}
            self.assertEqual(self.post("save", **d).status_code, 400)

    def test_save(self):
        r = self.post("save", **self.data)
        self.assertEqual(len(r.json()["people"]), 2)
        self.assertNotIn("year", r.json()["people"][0])

    def test_owner(self):
        self.client.force_login(User.objects.create_user("other"))
        for op in ("delete", "save", "revoke"):
            self.assertEqual(self.post(op, id=self.p.pk, **self.data).status_code, 404)

    def test_login_csrf(self):
        c = Client(enforce_csrf_checks=True)
        self.assertEqual(c.post("/api/login", {}, secure=True).status_code, 403)

    def test_guest(self):
        self.client.logout()
        self.assertEqual(self.post("save", **self.data).status_code, 401)

    def test_limits(self):
        with patch("cards.limit.time.time", return_value=1800000010):
            for op, n in [("login", 5), ("card", 30)]:
                for _ in range(n):
                    self.assertNotEqual(self.post(op).status_code, 429)
                self.assertEqual(self.post(op).status_code, 429)
                self.assertEqual(self.post(op)["Retry-After"], "50")

    def test_global(self):
        with patch("cards.limit.time.time", return_value=1800000010):
            for _ in range(120):
                self.assertEqual(
                    self.client.get("/api/state", secure=True).status_code, 200
                )
            self.assertEqual(
                self.client.get("/api/state", secure=True).status_code, 429
            )

    def test_window(self):
        self.client.logout()
        start, end = window(self.p, 2027)
        for t, status in [
            (start - timedelta(seconds=1), 404),
            (start, 200),
            (end - timedelta(seconds=1), 200),
            (end, 404),
        ]:
            with patch("cards.views.now", return_value=t.astimezone(timezone.utc)):
                r = self.post("card", link=token(self.p, 2027))
                self.assertEqual(r.status_code, status)
                self.assertNotIn("zone", r.json())
                self.assertEqual(
                    self.post("card", link=token(self.p, 2026)).status_code, 404
                )

    def test_revoke(self):
        old = token(self.p, 2027)
        self.post("revoke", id=self.p.pk)
        self.p.refresh_from_db()
        self.assertNotEqual(old, token(self.p, 2027))

    def test_leap(self):
        self.p.month, self.p.day = 2, 29
        self.assertEqual(window(self.p, 2027)[0].day, 28)
        self.assertEqual(window(self.p, 2028)[0].day, 29)

    def test_dst(self):
        self.p.day = 28
        a, b = window(self.p, 2027)
        self.assertEqual(b.timestamp() - a.timestamp(), 23 * 3600 + 60)

    def test_china(self):
        t = datetime(2027, 3, 15, tzinfo=timezone.utc)
        self.assertFalse(list(due(self.d, self.p, t - timedelta(minutes=1))))
        self.assertEqual([x[1] for x in due(self.d, self.p, t)], ["local"])
        self.assertEqual(
            [x[1] for x in due(self.d, self.p, t + timedelta(hours=7))],
            ["local", "recipient"],
        )

    @patch.dict("os.environ", VAPID_PRIVATE="fake", CONTACT="test@example.com")
    @patch("worker.webpush")
    def test_once(self, push):
        with patch(
            "worker.now", return_value=datetime(2027, 3, 15, tzinfo=timezone.utc)
        ):
            tick()
            tick()
            push.assert_called_once()

    def test_push_destination(self):
        self.assertEqual(
            self.post(
                "device", endpoint="https://example.org/test", zone="UTC"
            ).status_code,
            400,
        )

    def test_public_csrf(self):
        c = Client(enforce_csrf_checks=True)
        csrf = c.get("/api/csrf", secure=True).json()["csrf"]
        with patch(
            "cards.views.now",
            return_value=datetime(2027, 3, 15, 12, tzinfo=timezone.utc),
        ):
            r = c.post(
                "/api/card",
                {"link": token(self.p, 2027)},
                content_type="application/json",
                secure=True,
                HTTP_ORIGIN="https://testserver",
                HTTP_X_CSRFTOKEN=csrf,
            )
            self.assertEqual(r.status_code, 200)

    def test_clear(self):
        self.p.message = "Hallo"
        self.p.message_until = now()
        self.p.save()
        tick()
        self.p.refresh_from_db()
        self.assertEqual(self.p.message, "")

    @patch.dict("os.environ", VAPID_PRIVATE="fake", CONTACT="test@example.com")
    @patch("worker.webpush", side_effect=TimeoutError)
    def test_retry_limit(self, push):
        t = datetime(2027, 3, 15, tzinfo=timezone.utc)
        for minutes in (0, 0, 1, 2, 5, 21, 30, 40):
            with patch("worker.now", return_value=t + timedelta(minutes=minutes)):
                tick()
        self.assertEqual(push.call_count, 4)

    def test_card_assignment(self):
        for theme in ("rose", "night", "sage", "alpine", "sea", "deco"):
            data = {**self.data, "theme": theme, "name": "Yuki"}
            result = self.post("save", **data).json()
            other = next(p for p in result["people"] if p["name"] == "Yuki" and p["theme"] == theme)
            with patch("cards.views.now",return_value=datetime(2027,3,15,12,tzinfo=timezone.utc)):
                card = self.post("card",link=token(Person.objects.get(pk=other["id"]),2027)).json()
                self.assertEqual((card["name"],card["theme"]), ("Yuki",theme))
        self.p.refresh_from_db()
        self.assertEqual(self.p.theme,"sage")
        self.assertEqual(self.post("save",**{**self.data,"theme":"unknown"}).status_code,400)

    def test_luxury_cycle_and_manual_selection(self):
        from .calendar import theme_for
        from .views import show
        t = datetime(2027, 3, 15, 8, tzinfo=timezone.utc)
        data = {**self.data, "id": self.p.pk, "rotation": "luxury", "theme": "jade"}
        with patch("cards.views.now", return_value=t):
            self.assertEqual(self.post("save", **data).status_code, 200)
        self.p.refresh_from_db()
        self.assertEqual([theme_for(self.p,y) for y in range(2027,2032)],
                         ["jade","deco","onyx","pearl","jade"])
        next_t = t.replace(year=2028)
        self.assertEqual(show(self.p,next_t,True)["theme"],"deco")
        with patch("cards.views.now",return_value=next_t):
            guest=self.post("card",link=token(self.p,2028)).json()
            self.assertEqual(guest["theme"],"deco")
            self.assertNotIn("rotation",guest)
            self.assertEqual(self.post("save",**data,occurrenceYear=2027).status_code,409)
            self.assertEqual(self.post("save",**{**data,"theme":"pearl"}).status_code,200)
        self.p.refresh_from_db()
        self.assertEqual(theme_for(self.p,2029),"jade")
        self.assertEqual(self.post("save",**{**data,"rotation":"fixed"}).status_code,200)
        self.p.refresh_from_db()
        self.assertEqual(theme_for(self.p,2040),"jade")

    def test_rotation_boundary(self):
        from .views import show
        self.p.theme="onyx"
        self.p.rotation="all"
        self.p.rotation_start=2027
        self.p.zone="Asia/Shanghai"
        self.p.month,self.p.day=12,31
        t=datetime(2027,12,31,16,0,59,tzinfo=timezone.utc)
        self.assertEqual(show(self.p,t)["theme"],"onyx")
        self.assertEqual(show(self.p,t+timedelta(seconds=1))["theme"],"rose")
        from .calendar import theme_for
        self.assertEqual(len({theme_for(self.p,y) for y in range(2027,2036)}),9)

    def test_invalid_rotation(self):
        for mode in ("luxury","invalid",[]):
            self.assertEqual(self.post("save",**self.data,rotation=mode).status_code,400)

    def test_editable_greeting(self):
        t = datetime(2027, 3, 15, 8, tzinfo=timezone.utc)
        data = dict(self.data, id=self.p.pk, headline="Für dich", message="Viel Glück!\n\nRichard")
        with patch("cards.views.now", return_value=t):
            self.assertEqual(self.post("save", **data).status_code, 200)
            card = self.post("card", link=token(self.p,2027)).json()
            self.assertEqual(card["headline"], data["headline"])
            self.assertEqual(card["message"], data["message"])
        with patch("worker.now", return_value=t+timedelta(days=1)):
            tick()
        self.p.refresh_from_db()
        self.assertEqual((self.p.headline, self.p.message), ("",""))

    def test_greeting_limits(self):
        for key, length in (("message",1200), ("headline",90)):
            self.assertEqual(self.post("save",**self.data,**{key:"a"*length}).status_code,200)
            self.assertEqual(self.post("save",**self.data,**{key:"a"*(length+1)}).status_code,400)
