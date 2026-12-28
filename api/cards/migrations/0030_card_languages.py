from django.db import migrations, models


class Migration(migrations.Migration):
    """Room for "zh-Hant". Wider only: no row changes, and a previous release keeps writing."""
    dependencies = [("cards", "0029_birthday_voice")]

    operations = [
        migrations.AlterField("person", "language", models.CharField(db_default="de", default="de", max_length=8)),
        migrations.AlterField("occasion", "language", models.CharField(db_default="de", default="de", max_length=8)),
    ]
