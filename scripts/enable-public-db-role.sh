#!/usr/bin/env bash
# Give the public card service a database role of its own with few rights.
# For an installation from before December 2026; a new one has it from the start.
# Adds PUBLIC_DB_PASSWORD to .env, creates the role and restarts only
# public-api. Changes no data, no key and no link. Undone if a check fails.
#
#   sudo bash scripts/enable-public-db-role.sh
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077

[ -f .env ] || { echo "Abbruch: .env fehlt."; exit 1; }
grep -qx public-api <<< "$(docker compose config --services)" \
  || { echo "Abbruch: Der öffentliche Kartendienst ist nicht eingerichtet."; exit 1; }
docker compose exec -T api python -c 'import cards.public_role' 2>/dev/null \
  || { echo "Abbruch: Zuerst die neue Version installieren."; exit 1; }
if grep -q '^PUBLIC_DB_PASSWORD=.' .env; then
  echo "Die eigene Rolle ist schon eingerichtet."
  exit 0
fi

password=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')
[ "${#password}" = 64 ] || { echo "Abbruch: Kein Passwort erzeugt."; exit 1; }
backup=$(mktemp .env.before-role-XXXXXX)
cat .env > "$backup"
# Write into the existing file, so that its owner and mode stay.
restore() {
  cat "$backup" > .env
  rm -f "$backup"
  docker compose up -d --no-deps --no-build public-api >/dev/null 2>&1 || true
  echo "Abbruch: $1 Der Kartendienst verwendet wieder die gemeinsame Rolle."
  exit 1
}

# Through standard input, so the password shows up in no process list.
docker compose exec -T db psql -U postgres -d cards -q -v ON_ERROR_STOP=1 <<SQL || restore "Die Rolle ließ sich nicht anlegen."
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'cards_public') THEN CREATE ROLE cards_public; END IF;
END \$\$;
ALTER ROLE cards_public LOGIN PASSWORD '$password' NOSUPERUSER NOCREATEDB NOCREATEROLE;
SQL
docker compose exec -T api python -c '
import django
django.setup()
from cards.public_role import grant
raise SystemExit(not grant())' || restore "Die Rechte ließen sich nicht setzen."
{ grep -v '^PUBLIC_DB_PASSWORD=' "$backup" || true; echo "PUBLIC_DB_PASSWORD=$password"; } > .env

docker compose up -d --no-deps --no-build --wait --wait-timeout 120 public-api >/dev/null 2>&1 \
  || restore "Der Kartendienst startet damit nicht."
docker compose exec -T public-api python - <<'PY' || restore "Die Rechte stimmen nicht."
import django
django.setup()
from django.db import Error, connection
from cards.models import Occasion, Person, Signer
with connection.cursor() as c:
    c.execute("SELECT current_user")
    assert c.fetchone()[0] == "cards_public"
for model in (Person, Occasion, Signer):
    model.objects.first()
for table in ("cards_device", "django_session", "cards_invite"):
    try:
        with connection.cursor() as c:
            c.execute(f"SELECT 1 FROM {table}")
    except Error:
        continue
    raise SystemExit(table + " ist lesbar")
PY
rm -f "$backup"
echo "Geprüft: Der Kartendienst hat eine eigene Datenbankrolle und liest nur, was eine Karte braucht."
echo "Das neue Passwort steht in .env. Die nächste Sicherung enthält es."
