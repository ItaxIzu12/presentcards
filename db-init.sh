#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 --username postgres --dbname cards --set=pass="$APP_PASSWORD" <<'SQL'
CREATE ROLE cards LOGIN PASSWORD :'pass' NOSUPERUSER NOCREATEDB NOCREATEROLE;
ALTER DATABASE cards OWNER TO cards;
ALTER SCHEMA public OWNER TO cards;
SQL
