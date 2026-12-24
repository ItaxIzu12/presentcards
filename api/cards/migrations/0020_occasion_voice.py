from django.db import migrations, models


def keep_couples(apps, schema_editor):
    """Cards for couples always said "ihr". Now that this is a choice, existing ones keep it."""
    apps.get_model("cards", "Occasion").objects.filter(kind__in=("marriage", "wedding")).update(plural=True)


class Migration(migrations.Migration):
    """The formal "Sie", and whether one person writes or several. Existing cards keep their wording."""

    dependencies = [("cards", "0019_occasion_plural")]

    operations = [
        migrations.AddField("occasion", "formal", models.BooleanField(default=False, db_default=False)),
        migrations.AddField("occasion", "we", models.BooleanField(default=False, db_default=False)),
        migrations.RunPython(keep_couples, migrations.RunPython.noop, elidable=True),
    ]
