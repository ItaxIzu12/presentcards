"""PostgreSQL-specific indexes, independent of application model migrations."""
from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [("cards", "0006_statistics")]
    operations = [
        migrations.RunSQL(
            f"CREATE INDEX {name} ON {definition}",
            f"DROP INDEX {name}",
        )
        for name, definition in (
            ("pc_birthday_idx", "cards_person (month, day)"),
            ("pc_expired_msg_idx", "cards_person (message_until) WHERE message_until IS NOT NULL"),
            ("pc_notice_year_idx", "cards_notice (year)"),
        )
    ]
