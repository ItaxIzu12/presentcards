from django.db import migrations, models


class Migration(migrations.Migration):
    """Only new columns, with defaults of the database for the previous release."""
    dependencies = [("cards", "0030_card_languages")]

    operations = [
        migrations.AddField("occasion", "rule", models.CharField(blank=True, db_default="", default="", max_length=12)),
        migrations.AddField("occasion", "every", models.PositiveSmallIntegerField(db_default=1, default=1)),
        migrations.AddField("occasion", "since", models.PositiveSmallIntegerField(null=True)),
    ]
