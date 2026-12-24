from django.db import migrations, models


class Migration(migrations.Migration):
    """Whether a card addresses one person or several. Existing cards keep their "du"."""

    dependencies = [("cards", "0018_occasion_account_cascade")]

    operations = [migrations.AddField("occasion", "plural", models.BooleanField(default=False, db_default=False))]
