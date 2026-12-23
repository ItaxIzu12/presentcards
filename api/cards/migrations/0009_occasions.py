import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('cards', '0008_notice_lifecycle'),
    ]

    operations = [
        migrations.CreateModel(
            name='Occasion',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('kind', models.CharField(max_length=12)),
                ('label', models.CharField(blank=True, default='', max_length=60)),
                ('day', models.PositiveSmallIntegerField()),
                ('month', models.PositiveSmallIntegerField()),
                ('person', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='cards.person')),
            ],
        ),
        migrations.CreateModel(
            name='OccasionNotice',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('attempts', models.IntegerField(default=1)),
                ('retry_at', models.DateTimeField(null=True)),
                ('year', models.IntegerField()),
                ('kind', models.CharField(max_length=16)),
                ('delivered', models.DateTimeField(null=True)),
                ('status', models.CharField(db_default='sending', default='sending', max_length=12)),
                ('due_at', models.DateTimeField(null=True)),
                ('lease_until', models.DateTimeField(null=True)),
                ('error', models.CharField(blank=True, db_default='', default='', max_length=16)),
                ('received', models.DateTimeField(null=True)),
                ('device', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='cards.device')),
                ('occasion', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='cards.occasion')),
            ],
            options={
                'indexes': [models.Index(fields=['status'], name='cards_occasionnotice_status')],
                'unique_together': {('device', 'occasion', 'year', 'kind')},
            },
        ),
    ]
