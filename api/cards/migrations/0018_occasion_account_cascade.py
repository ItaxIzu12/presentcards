from django.db import migrations

# As in 0010: after a rollback the previous release does not know the
# column "account" and could not delete an account it refers to.
CASCADE = """
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conrelid::regclass AS place, conname AS name, pg_get_constraintdef(oid) AS definition
           FROM pg_constraint
           WHERE contype = 'f' AND confdeltype <> 'c'
             AND conrelid = 'cards_occasion'::regclass
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I, ADD CONSTRAINT %I %s', c.place, c.name, c.name,
                   replace(c.definition, ' DEFERRABLE', ' ON DELETE CASCADE DEFERRABLE'));
  END LOOP;
END $$;
"""


class Migration(migrations.Migration):
    dependencies = [("cards", "0017_occasion_recipient")]

    operations = [migrations.RunSQL(CASCADE, migrations.RunSQL.noop)]
