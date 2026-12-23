from django.db import migrations

# Django deletes dependent rows itself and creates plain foreign keys. After a
# rollback the previous release does not know these tables and could no longer
# delete a person or device they refer to. So the database does it as well.
CASCADE = """
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conrelid::regclass AS place, conname AS name, pg_get_constraintdef(oid) AS definition
           FROM pg_constraint
           WHERE contype = 'f' AND confdeltype <> 'c'
             AND conrelid IN ('cards_occasion'::regclass, 'cards_occasionnotice'::regclass)
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I, ADD CONSTRAINT %I %s', c.place, c.name, c.name,
                   replace(c.definition, ' DEFERRABLE', ' ON DELETE CASCADE DEFERRABLE'));
  END LOOP;
END $$;
"""


class Migration(migrations.Migration):
    dependencies = [("cards", "0009_occasions")]

    operations = [migrations.RunSQL(CASCADE, migrations.RunSQL.noop)]
