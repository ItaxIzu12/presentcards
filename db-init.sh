#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 --username postgres --dbname cards --set=pass="$APP_PASSWORD" <<'SQL'
CREATE ROLE cards LOGIN PASSWORD :'pass' NOSUPERUSER NOCREATEDB NOCREATEROLE;
ALTER DATABASE cards OWNER TO cards;
ALTER SCHEMA public OWNER TO cards;
SQL
# The public card service. What it may do is in api/cards/public_role.py. An
# existing database gets this role from scripts/enable-public-db-role.sh.
if [ -n "${PUBLIC_PASSWORD:-}" ]; then
  psql -v ON_ERROR_STOP=1 --username postgres --dbname cards --set=pass="$PUBLIC_PASSWORD" <<'SQL'
CREATE ROLE cards_public LOGIN PASSWORD :'pass' NOSUPERUSER NOCREATEDB NOCREATEROLE;
SQL
fi
