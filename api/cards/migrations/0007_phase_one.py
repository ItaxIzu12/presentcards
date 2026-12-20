from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("cards", "0006_statistics"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]
    operations = [
        migrations.AddField(model_name="notice", name="delivered",
                            field=models.DateTimeField(null=True)),
        migrations.CreateModel(name="CardEvent", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("year", models.IntegerField()),
            ("kind", models.CharField(max_length=12)),
            ("at", models.DateTimeField(auto_now_add=True, db_index=True)),
            ("person", models.ForeignKey(on_delete=models.CASCADE, to="cards.person")),
        ], options={"unique_together": {("person", "year", "kind")}}),
        migrations.CreateModel(name="Invite", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("digest", models.CharField(max_length=64, unique=True)),
            ("created", models.DateTimeField(auto_now_add=True)),
            ("expires", models.DateTimeField()),
            ("used", models.DateTimeField(null=True)),
            ("created_by", models.ForeignKey(null=True, on_delete=models.SET_NULL, related_name="+", to=settings.AUTH_USER_MODEL)),
            ("used_by", models.OneToOneField(null=True, on_delete=models.SET_NULL, related_name="+", to=settings.AUTH_USER_MODEL)),
        ]),
    ]
