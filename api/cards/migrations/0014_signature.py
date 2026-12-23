from django.db import migrations, models


class Migration(migrations.Migration):
    """The sender's own name at the end of a card, only if they write one."""

    dependencies = [
        ('cards', '0013_occasion_cards'),
    ]

    operations = [
        migrations.AddField(
            model_name=model,
            name='signature',
            field=models.CharField(blank=True, db_default='', default='', max_length=60),
        )
        for model in ('occasion', 'person')
    ]
