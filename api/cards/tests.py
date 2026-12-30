import json
from django.utils.timezone import now
from datetime import datetime, timezone, timedelta
from unittest.mock import patch
from django.test import TestCase, Client, override_settings
from django.contrib.auth.models import User
from .models import Person, Device
from .calendar import CYCLES, window, token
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
        r = self.post("save", **{**self.data, "name": "B"})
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

            data = json.loads(push.call_args.kwargs["data"])
            self.assertEqual((data["id"], data["y"], data["k"]), (str(self.p.pk), 2027, "local"))
            self.assertNotIn("name", data)

    @patch.dict("os.environ", VAPID_PRIVATE="fake", CONTACT="test@example.com")
    @patch("worker.webpush")
    def test_names_per_device(self, push):
        settings = dict(endpoint=self.d.endpoint, keys=dict(auth="a", p256dh="b"),
                        mode="local", hour=8, zone=self.d.zone)
        self.assertEqual(self.post("device", **settings, showName="false").status_code, 400)
        self.assertEqual(self.post("device", **settings, showName=True).status_code, 200)
        self.assertTrue(self.post("push-status", endpoint=self.d.endpoint).json()["showName"])
        second = Person.objects.create(owner=self.u, **{**self.data, "name": "Léa"})
        with patch("worker.now", return_value=datetime(2027, 3, 15, tzinfo=timezone.utc)):
            tick()
        self.assertCountEqual([{k: v for k, v in json.loads(c.kwargs["data"]).items() if k in ("id", "name")}
                               for c in push.call_args_list],
                              [{"id": str(p.pk), "name": p.name} for p in (self.p, second)])
        self.assertEqual(push.call_args.kwargs["subscription_info"]["keys"], settings["keys"])
        # The future worker tick also purges expired sessions.
        self.client.force_login(self.u)
        self.assertEqual(self.post("device", **settings, showName=False).status_code, 200)
        self.assertFalse(self.post("push-status", endpoint=self.d.endpoint).json()["showName"])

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
            data = {**self.data, "theme": theme, "name": "Yuki " + theme}
            result = self.post("save", **data).json()
            other = next(p for p in result["people"] if p["name"] == "Yuki " + theme and p["theme"] == theme)
            with patch("cards.views.now",return_value=datetime(2027,3,15,12,tzinfo=timezone.utc)):
                card = self.post("card",link=token(Person.objects.get(pk=other["id"]),2027)).json()
                self.assertEqual((card["name"],card["theme"]), ("Yuki " + theme,theme))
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

    def test_second_edition_keeps_old_cycles_and_adds_new_designs(self):
        from .calendar import theme_for, LUXURY, ALL_THEMES
        self.assertEqual(LUXURY, ("onyx", "pearl", "jade", "deco"))
        self.assertEqual(len(ALL_THEMES), 9)
        t = datetime(2027, 3, 15, 8, tzinfo=timezone.utc)
        with patch("cards.views.now", return_value=t):
            for theme in ("bordeaux", "champagne", "marble"):
                self.assertEqual(self.post("save", **{**self.data, "id": self.p.pk, "rotation": "fixed", "theme": theme}).status_code, 200)
            self.assertEqual(self.post("save", **{**self.data, "id": self.p.pk, "rotation": "luxury", "theme": "marble"}).status_code, 400)
            self.assertEqual(self.post("save", **{**self.data, "id": self.p.pk, "rotation": "luxury2", "theme": "marble"}).status_code, 200)
        self.p.refresh_from_db()
        self.assertEqual([theme_for(self.p, y) for y in range(2027, 2030)], ["marble", "deco", "onyx"])

    def test_third_edition(self):
        # Offered with its own cycle. The earlier cycles never show it.
        for theme in ("emerald", "orrery", "koi"):
            with self.subTest(theme=theme):
                self.assertEqual(self.post("save", **{**self.data, "id": self.p.pk, "rotation": "all3", "theme": theme}).status_code, 200)
                self.assertEqual(self.post("save", **{**self.data, "id": self.p.pk, "rotation": "fixed", "theme": theme}).status_code, 200)
                self.assertEqual(self.post("save", **{**self.data, "id": self.p.pk, "rotation": "all2", "theme": theme}).status_code, 400)
        self.assertEqual(sorted(CYCLES["all3"]), sorted({*CYCLES["all2"], "emerald", "orrery", "koi"}))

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

    def test_signature_ends_with_the_card(self):
        t = datetime(2027, 3, 15, 8, tzinfo=timezone.utc)
        data = dict(self.data, id=self.p.pk)
        with patch("cards.views.now", return_value=t):
            self.assertEqual(self.post("card", link=token(self.p, 2027)).json()["signature"], "")
            self.assertEqual(self.post("save", **data, signature="  Deine   Anna ").status_code, 200)
            self.assertEqual(self.post("card", link=token(self.p, 2027)).json()["signature"], "Deine Anna")
        with patch("worker.now", return_value=t):
            tick()
        self.p.refresh_from_db()
        self.assertEqual(self.p.signature, "Deine Anna")
        # A previous release clears the text and leaves what it does not know.
        type(self.p).objects.filter(pk=self.p.pk).update(message_until=None)
        with patch("cards.views.now", return_value=t):
            self.assertEqual(self.post("card", link=token(self.p, 2027)).json()["signature"], "")
        with patch("worker.now", return_value=t):
            tick()
        self.p.refresh_from_db()
        self.assertEqual(self.p.signature, "")
        with patch("cards.views.now", return_value=t):
            self.post("save", **data, signature="Anna")
        with patch("worker.now", return_value=t + timedelta(days=1)):
            tick()
        self.p.refresh_from_db()
        self.assertEqual((self.p.signature, self.p.message_until), ("", None))

    def test_greeting_limits(self):
        for key, length in (("message",1200), ("headline",90), ("signature",60)):
            data = {**self.data, "name": key}
            self.assertEqual(self.post("save",**data,**{key:"a"*(length+1)}).status_code,400)
            self.assertEqual(self.post("save",**data,**{key:"a"*length}).status_code,200)

    @override_settings(PUBLIC_CARD_ORIGIN="https://cards.example.com:8443")
    def test_share_origin_is_only_returned_to_owner(self):
        self.assertEqual(self.client.get("/api/state", secure=True).json()["publicCardOrigin"],
                         "https://cards.example.com:8443")
        self.client.logout()
        result = self.client.get("/api/state", secure=True).json()
        self.assertEqual(result["publicCardOrigin"], "")
        self.assertEqual(result["people"], [])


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
class PublicCardsTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user("private-owner", password="private-test-password")
        self.person = Person.objects.create(
            owner=self.owner, name="Birthday guest", day=15, month=3,
            zone="Europe/Berlin", theme="onyx", message="Just for you",
            message_until=datetime(2027, 3, 16, tzinfo=timezone.utc),
        )
        self.client = Client(enforce_csrf_checks=True)
        self.csrf = self.client.get("/api/csrf", secure=True).json()["csrf"]

    def post(self, path, body):
        return self.client.post(path, body, content_type="application/json", secure=True,
                                HTTP_ORIGIN="https://testserver", HTTP_X_CSRFTOKEN=self.csrf)

    def test_private_routes_absent_even_with_private_session(self):
        self.client.force_login(self.owner)
        for operation in ("state", "login", "logout", "save", "delete", "revoke", "device", "sync", "disable"):
            for method in ("GET", "POST"):
                with self.subTest(operation=operation, method=method):
                    result = (self.client.get("/api/" + operation, secure=True) if method == "GET"
                              else self.post("/api/" + operation, {"id": self.person.pk}))
                    self.assertEqual(result.status_code, 404)
        self.person.refresh_from_db()
        self.assertEqual(self.person.name, "Birthday guest")

    def test_card_returns_only_intended_fields(self):
        with patch("cards.views.now", return_value=datetime(2027, 3, 15, 12, tzinfo=timezone.utc)):
            result = self.post("/api/card", {"link": token(self.person, 2027)})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(set(result.json()), {"name", "theme", "headline", "message", "signature", "senders", "expires"})
        self.assertNotIn("sessionid", result.cookies)
        self.assertEqual(result.json()["message"], "Just for you")

    def test_expired_future_tampered_and_revoked_cards_rejected(self):
        start, end = window(self.person, 2027)
        link = token(self.person, 2027)
        for moment in (start - timedelta(seconds=1), end):
            with patch("cards.views.now", return_value=moment):
                self.assertEqual(self.post("/api/card", {"link": link}).status_code, 404)
        with patch("cards.views.now", return_value=start):
            self.assertEqual(self.post("/api/card", {"link": link[:-1] + ("0" if link[-1] != "0" else "1")}).status_code, 404)
            import uuid
            self.person.salt = uuid.uuid4()
            self.person.save(update_fields=["salt"])
            self.assertEqual(self.post("/api/card", {"link": link}).status_code, 404)
            self.assertEqual(self.post("/api/card", {"link": token(self.person, 2027)}).status_code, 200)

    def test_csrf_required_and_cross_origin_rejected(self):
        self.assertIn("presentcards_public_csrf", self.client.cookies)
        self.assertEqual(self.client.post("/api/card", {}, content_type="application/json", secure=True).status_code, 403)
        response = self.client.post("/api/card", {}, content_type="application/json", secure=True,
                                    HTTP_ORIGIN="https://unrelated.example", HTTP_X_CSRFTOKEN=self.csrf)
        self.assertEqual(response.status_code, 403)

    def test_unsupported_methods_and_paths_rejected(self):
        self.assertEqual(self.client.get("/api/card", secure=True).status_code, 405)
        self.assertEqual(self.post("/api/csrf", {}).status_code, 405)
        for path in ("/api/card/", "/api/state/", "/admin/", "/api/anything"):
            self.assertEqual(self.client.get(path, secure=True).status_code, 404)

    def test_public_limits_do_not_consume_private_limit(self):
        with patch("cards.limit.time.time", return_value=1800000010):
            for _ in range(30):
                self.assertNotEqual(self.post("/api/card", {"link": "invalid"}).status_code, 429)
            self.assertEqual(self.post("/api/card", {"link": "invalid"}).status_code, 429)
            with override_settings(RATE_LIMIT_NAMESPACE=""):
                self.assertNotEqual(self.post("/api/card", {"link": "invalid"}).status_code, 429)


class PublicLoginSecurityTests(TestCase):
    """The management endpoint is reachable publicly, but data still needs auth."""

    def setUp(self):
        self.user = User.objects.create_user('owner', password='Test-only-long-password-42!')
        self.person = Person.objects.create(owner=self.user, name='Private birthday',
                                           day=1, month=1, zone='UTC', theme='onyx')
        self.browser = Client(enforce_csrf_checks=True)

    def headers(self):
        state = self.browser.get('/api/state', secure=True).json()
        return {'HTTP_X_CSRFTOKEN': state['csrf'], 'HTTP_ORIGIN': 'https://testserver'}

    def post(self, operation, data, headers):
        return self.browser.post('/api/' + operation, data, content_type='application/json',
                                 secure=True, **headers)

    def test_anonymous_state_and_every_management_mutation(self):
        response = self.browser.get('/api/state', secure=True)
        self.assertEqual(response.json()['people'], [])
        self.assertEqual(response.json()['user'], '')
        self.assertEqual(response.json()['holidays'], [])
        self.assertIn('no-store', response['Cache-Control'])
        for operation in ('save', 'delete', 'revoke', 'device', 'sync', 'disable', 'logout'):
            self.assertEqual(self.post(operation, {'id': self.person.pk}, self.headers()).status_code, 401)
        self.assertTrue(Person.objects.filter(pk=self.person.pk).exists())

    def test_login_rotates_session_and_logout_invalidates_replay(self):
        from django.conf import settings
        headers = self.headers()
        response = self.post('login', {'username': 'owner', 'password': 'Test-only-long-password-42!'}, headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['people'][0]['name'], 'Private birthday')
        self.assertEqual({'kind', 'region', 'date'}, set(response.json()['holidays'][0]))
        cookie = response.cookies[settings.SESSION_COOKIE_NAME]
        self.assertTrue(cookie['secure'])
        self.assertTrue(cookie['httponly'])
        self.assertEqual(cookie['samesite'], 'Strict')
        old_session = cookie.value
        # CSRF token from before login must no longer authorize mutations.
        self.assertEqual(self.post('delete', {'id': self.person.pk}, headers).status_code, 403)
        self.assertEqual(self.post('logout', {}, self.headers()).status_code, 200)
        replay = Client()
        replay.cookies[settings.SESSION_COOKIE_NAME] = old_session
        self.assertEqual(replay.get('/api/state', secure=True).json()['people'], [])

    def test_login_rejects_bad_password_and_cross_origin(self):
        headers = self.headers()
        credentials = {'username': 'owner', 'password': 'wrong-password'}
        self.assertEqual(self.post('login', credentials, headers).status_code, 401)
        credentials['password'] = 'Test-only-long-password-42!'
        self.assertEqual(self.post('login', credentials, {**headers, 'HTTP_ORIGIN': 'https://evil.example'}).status_code, 403)
        self.assertEqual(self.browser.get('/api/state', secure=True).json()['people'], [])

    def test_logged_in_account_cannot_read_other_accounts_birthdays(self):
        other = User.objects.create_user('different-owner', password='Different-long-password-42!')
        Person.objects.create(owner=other, name='Other private birthday', day=2, month=2, zone='UTC', theme='rose')
        response = self.post('login', {'username': 'owner', 'password': 'Test-only-long-password-42!'}, self.headers())
        self.assertEqual([p['name'] for p in response.json()['people']], ['Private birthday'])
