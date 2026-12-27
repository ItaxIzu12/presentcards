import django.db.models.deletion
from django.db import migrations, models

ID = ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID"))
CASCADE = django.db.models.deletion.CASCADE


class Migration(migrations.Migration):
    dependencies = [("cards", "0026_relation_cascade")]

    operations = [
        migrations.CreateModel(
            name="OccasionLead",
            fields=[
                ID,
                ("days", models.PositiveSmallIntegerField()),
                ("occasion", models.OneToOneField(on_delete=CASCADE, related_name="early", to="cards.occasion")),
            ],
        ),
        migrations.CreateModel(
            name="ReminderChoice",
            fields=[
                ID,
                ("hour", models.PositiveSmallIntegerField(null=True)),
                ("muted", models.BooleanField(db_default=False, default=False)),
                ("occasion", models.OneToOneField(null=True, on_delete=CASCADE, related_name="choice", to="cards.occasion")),
                ("person", models.OneToOneField(null=True, on_delete=CASCADE, related_name="choice", to="cards.person")),
            ],
            options={
                "constraints": [models.CheckConstraint(
                    name="cards_choice_one_subject",
                    condition=models.Q(("occasion", None), ("person__isnull", False))
                    | models.Q(("occasion__isnull", False), ("person", None)))],
            },
        ),
        migrations.CreateModel(
            name="LeadNotice",
            fields=[
                ID,
                ("attempts", models.IntegerField(default=1)),
                ("retry_at", models.DateTimeField(null=True)),
                ("year", models.IntegerField()),
                ("kind", models.CharField(max_length=16)),
                ("delivered", models.DateTimeField(null=True)),
                ("status", models.CharField(db_default="sending", default="sending", max_length=12)),
                ("due_at", models.DateTimeField(null=True)),
                ("lease_until", models.DateTimeField(null=True)),
                ("error", models.CharField(blank=True, db_default="", default="", max_length=16)),
                ("received", models.DateTimeField(null=True)),
                ("device", models.ForeignKey(on_delete=CASCADE, to="cards.device")),
                ("lead", models.ForeignKey(on_delete=CASCADE, to="cards.occasionlead")),
            ],
            options={
                "indexes": [models.Index(fields=["status"], name="cards_leadnotice_status")],
                "unique_together": {("device", "lead", "year", "kind")},
            },
        ),
    ]
