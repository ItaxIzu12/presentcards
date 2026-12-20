from django.db import migrations, models


def assign_owner(apps, schema_editor):
    admins = list(apps.get_model("auth", "User").objects.filter(is_superuser=True)[:2])
    if len(admins) == 1 and admins[0].is_active:
        apps.get_model("cards", "StatisticsOwner").objects.create(id=1, owner_id=admins[0].pk)


class Migration(migrations.Migration):
    dependencies = [("cards", "0005_person_headline")]
    operations = [
        migrations.CreateModel(name="StatisticsOwner", fields=[
            ("id", models.PositiveSmallIntegerField(primary_key=True, default=1, serialize=False)),
            ("owner", models.ForeignKey(to="auth.user", on_delete=models.CASCADE)),
        ]),
        migrations.CreateModel(name="ThemeTotal", fields=[
            ("theme", models.CharField(primary_key=True, max_length=20, serialize=False)),
            ("shared", models.PositiveBigIntegerField(default=0)),
            ("copied", models.PositiveBigIntegerField(default=0)),
        ]),
        migrations.RunPython(assign_owner, migrations.RunPython.noop),
    ]
