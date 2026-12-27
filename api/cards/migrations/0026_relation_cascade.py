from django.db import migrations

# As in 0012: after a rollback the previous release does not know this table
# and could not delete a person it refers to.
CASCADE = """
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conrelid::regclass AS place, conname AS name, pg_get_constraintdef(oid) AS definition
           FROM pg_constraint
           WHERE contype = 'f' AND confdeltype <> 'c' AND conrelid = 'cards_relation'::regclass
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I, ADD CONSTRAINT %I %s', c.place, c.name, c.name,
                   replace(c.definition, ' DEFERRABLE', ' ON DELETE CASCADE DEFERRABLE'));
  END LOOP;
END $$;
"""


class Migration(migrations.Migration):
    dependencies = [("cards", "0025_relation")]

    operations = [migrations.RunSQL(CASCADE, migrations.RunSQL.noop)]
