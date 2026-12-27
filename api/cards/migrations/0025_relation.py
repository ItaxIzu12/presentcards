import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("cards", "0024_hidden_holiday_cascade")]

    operations = [
        migrations.AddField("person", "language", models.CharField(db_default="de", default="de", max_length=2)),
        migrations.AddField("person", "formal", models.BooleanField(db_default=False, default=False)),
        migrations.CreateModel(
            name="Relation",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("kind", models.CharField(max_length=12)),
                ("label", models.CharField(blank=True, db_default="", default="", max_length=30)),
                ("person", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="relation",
                                                to="cards.person")),
            ],
        ),
    ]
