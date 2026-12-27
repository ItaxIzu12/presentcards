from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("cards", "0028_personal_reminders_cascade")]

    operations = [
        migrations.AddField("person", "plural", models.BooleanField(db_default=False, default=False)),
        migrations.AddField("person", "we", models.BooleanField(db_default=False, default=False)),
    ]
