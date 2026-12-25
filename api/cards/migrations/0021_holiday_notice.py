import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    """One reminder per device, holiday and year. The rows per card stay; the worker takes them over."""

    dependencies = [("cards", "0020_occasion_voice")]

    operations = [
        migrations.CreateModel(
            name="HolidayNotice",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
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
                ("holiday", models.CharField(max_length=16)),
                ("device", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to="cards.device")),
            ],
            options={
                "indexes": [models.Index(fields=["status"], name="cards_holidaynotice_status")],
                "unique_together": {("device", "holiday", "year")},
            },
        ),
    ]
