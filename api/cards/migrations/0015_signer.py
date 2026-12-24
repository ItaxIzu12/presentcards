import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("cards", "0014_signature")]

    operations = [
        migrations.CreateModel(
            name="Signer",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("position", models.PositiveSmallIntegerField()),
                ("name", models.CharField(max_length=60)),
                ("style", models.CharField(max_length=12)),
                ("drawing", models.CharField(blank=True, default="", max_length=1400)),
                ("occasion", models.ForeignKey(null=True, on_delete=django.db.models.deletion.CASCADE,
                                               related_name="signers", to="cards.occasion")),
                ("person", models.ForeignKey(null=True, on_delete=django.db.models.deletion.CASCADE,
                                             related_name="signers", to="cards.person")),
            ],
            options={
                "ordering": ["position", "pk"],
                "constraints": [models.CheckConstraint(
                    condition=models.Q(("occasion", None), ("person__isnull", False))
                    | models.Q(("occasion__isnull", False), ("person", None)),
                    name="cards_signer_one_card")],
            },
        ),
    ]
