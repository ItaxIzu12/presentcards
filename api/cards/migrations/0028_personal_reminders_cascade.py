from django.db import migrations

# As in 0012: after a rollback the previous release does not know these tables
# and could not delete a person, an occasion or a device they refer to.
CASCADE = """
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conrelid::regclass AS place, conname AS name, pg_get_constraintdef(oid) AS definition
           FROM pg_constraint
           WHERE contype = 'f' AND confdeltype <> 'c' AND conrelid IN
             ('cards_occasionlead'::regclass, 'cards_reminderchoice'::regclass, 'cards_leadnotice'::regclass)
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I, ADD CONSTRAINT %I %s', c.place, c.name, c.name,
                   replace(c.definition, ' DEFERRABLE', ' ON DELETE CASCADE DEFERRABLE'));
  END LOOP;
END $$;
"""


class Migration(migrations.Migration):
    dependencies = [("cards", "0027_personal_reminders")]

    operations = [migrations.RunSQL(CASCADE, migrations.RunSQL.noop)]
