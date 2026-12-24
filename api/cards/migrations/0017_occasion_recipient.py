import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    """Occasions without a person. Existing rows stay as they are and keep their person."""

    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL), ("cards", "0016_signer_cascade")]

    operations = [
        migrations.AlterField("occasion", "person", models.ForeignKey(
            null=True, on_delete=django.db.models.deletion.CASCADE, to="cards.person")),
        migrations.AddField("occasion", "account", models.ForeignKey(
            null=True, on_delete=django.db.models.deletion.CASCADE, to=settings.AUTH_USER_MODEL)),
        migrations.AddField("occasion", "own_zone", models.CharField(
            blank=True, db_default="", default="", max_length=64)),
        migrations.AddConstraint("occasion", models.CheckConstraint(
            condition=models.Q(("account", None), ("own_zone", ""), ("person__isnull", False))
            | models.Q(("account__isnull", False), ("person", None), models.Q(("own_zone", ""), _negated=True),
                       models.Q(("recipient", ""), _negated=True)),
            name="cards_occasion_one_recipient")),
    ]
