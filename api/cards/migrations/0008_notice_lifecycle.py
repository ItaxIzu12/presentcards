from django.db import migrations, models


def classify(apps, schema_editor):
    # Rows from before the lifecycle: handed over, waiting for a retry, or
    # stuck after a worker crash (counted as failed, nothing is resent).
    Notice = apps.get_model("cards", "Notice")
    Notice.objects.exclude(delivered=None).update(status="delivered")
    Notice.objects.filter(delivered=None).exclude(retry_at=None).update(status="retry")
    Notice.objects.filter(delivered=None, retry_at=None).update(status="failed", error="unknown")


class Migration(migrations.Migration):
    dependencies = [("cards", "0007_phase_one")]

    operations = [
        migrations.AddField("notice", "status", models.CharField(default="sending", db_default="sending", max_length=12)),
        migrations.AddField("notice", "due_at", models.DateTimeField(null=True)),
        migrations.AddField("notice", "lease_until", models.DateTimeField(null=True)),
        migrations.AddField("notice", "error", models.CharField(blank=True, default="", db_default="", max_length=16)),
        migrations.AddField("notice", "received", models.DateTimeField(null=True)),
        migrations.RunPython(classify, migrations.RunPython.noop),
        migrations.AddIndex("notice", models.Index(fields=["status"], name="cards_notice_status")),
        migrations.CreateModel(
            name="WorkerState",
            fields=[
                ("id", models.PositiveSmallIntegerField(default=1, primary_key=True, serialize=False)),
                ("started", models.DateTimeField(null=True)),
                ("beat", models.DateTimeField(null=True)),
                ("outages", models.PositiveIntegerField(default=0)),
                ("longest_gap", models.PositiveIntegerField(default=0)),
                ("invalid_subscriptions", models.PositiveIntegerField(default=0)),
            ],
        ),
    ]
