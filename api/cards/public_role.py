"""What the public card service may do in the database.

It answers strangers, so it signs in with a role of its own (public_settings.py
through DB_USER in compose.yaml). A flaw there must not reach password hashes,
sessions, invites or push subscriptions, and must not change any card.

The role itself is created by db-init.sh or scripts/enable-public-db-role.sh.
Its rights are set anew after every migration, so the list below is all there
is, and a new table stays closed until it is entered here.
"""
from django.db import connections, transaction

ROLE = "cards_public"
RIGHTS = {
    "cards_person": "SELECT",
    "cards_occasion": "SELECT",
    "cards_signer": "SELECT",
    # Only whether the owner may still sign in. Never the password.
    "auth_user": "SELECT (id, is_active)",
    # A card was opened, once per year. Cannot be changed or deleted.
    "cards_cardevent": "SELECT, INSERT",
    # The limits per visitor.
    "cards_bucket": "SELECT, INSERT, UPDATE",
}


def grant(using="default"):
    """Reset the rights. Does nothing where the role was never set up."""
    connection = connections[using]
    with transaction.atomic(using=using), connection.cursor() as cursor:
        cursor.execute("SELECT 1 FROM pg_roles WHERE rolname = %s", [ROLE])
        if not cursor.fetchone():
            return False
        cursor.execute(f"REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {ROLE}")
        cursor.execute(f"REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM {ROLE}")
        cursor.execute(f"GRANT USAGE ON SCHEMA public TO {ROLE}")
        # An older schema does not have every table yet.
        existing = set(connection.introspection.table_names(cursor))
        for table, rights in RIGHTS.items():
            if table in existing:
                cursor.execute(f"GRANT {rights} ON {table} TO {ROLE}")
    return True


def after_migrate(using, **kwargs):
    grant(using)
