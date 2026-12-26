"""The public card service works with its own database role, and can do nothing else."""
import re
from datetime import timedelta

from django.contrib.auth.models import User
from django.db import ProgrammingError, connection, transaction
from django.test import Client, TestCase, override_settings
from django.utils.timezone import now

from .calendar import occasion_token, occurrence, token
from .models import CardEvent, Occasion, Person, Signer
from .public_role import RIGHTS, ROLE, grant


class PublicRole(TestCase):
    def setUp(self):
        t = now()
        self.user = User.objects.create_user("besitzer", password="ein-langes-passwort")
        self.person = Person.objects.create(
            owner=self.user, name="Test", month=t.month, day=t.day, zone="UTC", theme="onyx",
            message="Hallo", message_until=t + timedelta(days=1))
        Signer.objects.create(person=self.person, position=0, name="Alex", style="vibes")
        self.occasion = Occasion.objects.create(
            account=self.user, own_zone="UTC", recipient="Familie Test", kind="custom", label="Privat",
            day=t.day, month=t.month)
        with connection.cursor() as c:
            c.execute("SELECT 1 FROM pg_roles WHERE rolname = %s", [ROLE])
            if not c.fetchone():
                c.execute(f"CREATE ROLE {ROLE} NOLOGIN")  # gone with the test's transaction

    def become_public(self):
        self.assertTrue(grant())
        with connection.cursor() as c:
            c.execute(f"SET LOCAL ROLE {ROLE}")

    def back(self):
        with connection.cursor() as c:
            c.execute("RESET ROLE")

    def refused(self, sql):
        with self.assertRaisesMessage(ProgrammingError, "permission denied"), transaction.atomic():
            with connection.cursor() as c:
                c.execute(sql)

    @override_settings(ROOT_URLCONF="cards.public_urls", RATE_LIMIT_NAMESPACE="public-cards:", MIDDLEWARE=[
        "django.middleware.security.SecurityMiddleware", "cards.limit.Limit",
        "django.middleware.csrf.CsrfViewMiddleware"])
    def test_every_public_route_works(self):
        links = (token(self.person, occurrence(self.person, now())[0]),
                 occasion_token(self.occasion, occurrence(self.occasion, now())[0]))
        self.become_public()
        c = Client()
        self.assertEqual(c.get("/api/csrf", secure=True).status_code, 200)
        for link, name in zip(links, ("Test", "Familie Test")):
            for _ in range(2):  # the second visit finds the entry of the first
                r = c.post("/api/card", {"link": link}, content_type="application/json", secure=True)
                self.assertEqual((r.status_code, r.json()["name"]), (200, name))
        r = c.post("/api/card-interest", {"link": links[0]}, content_type="application/json", secure=True)
        self.assertEqual(r.status_code, 200)
        self.back()
        self.assertEqual(set(CardEvent.objects.values_list("kind", flat=True)), {"opened", "interest"})

    def test_nothing_else_is_open(self):
        self.become_public()
        with connection.cursor() as c:
            tables = connection.introspection.table_names(c)
            c.execute("""SELECT t, r FROM unnest(%s::text[]) t, unnest(ARRAY['SELECT','INSERT','UPDATE','REFERENCES']) r
                         WHERE has_any_column_privilege(%s, t, r)
                         UNION SELECT t, r FROM unnest(%s::text[]) t, unnest(ARRAY['DELETE','TRUNCATE','TRIGGER']) r
                         WHERE has_table_privilege(%s, t, r)""", [tables, ROLE, tables, ROLE])
            found = set(c.fetchall())
        self.assertEqual(found, {(table, right.split(" (")[0]) for table, rights in RIGHTS.items()
                                 for right in re.split(r", (?=[A-Z])", rights)})
        self.refused("SELECT password FROM auth_user")
        self.refused("SELECT username FROM auth_user")
        self.refused("CREATE TABLE extra (id int)")

    def test_rights_given_by_hand_disappear(self):
        with connection.cursor() as c:
            c.execute(f"GRANT SELECT (password) ON auth_user TO {ROLE}")
            c.execute(f"GRANT ALL ON cards_device TO {ROLE}")
        self.become_public()
        self.refused("SELECT password FROM auth_user")
        self.refused("SELECT 1 FROM cards_device")
