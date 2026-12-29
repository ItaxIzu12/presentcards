#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 scripts/test_deployment_checks.py
python3 scripts/test_check_health.py
docker build -t presentcards-test ./api
docker build -t presentcards-web-test ./web
docker run --rm -e DOMAIN=localhost presentcards-web-test caddy validate --config /etc/caddy/Caddyfile
docker run --rm -e CARD_DOMAIN=localhost -v "$PWD/web/Caddyfile.domain:/etc/caddy/Caddyfile:ro" presentcards-web-test caddy validate --config /etc/caddy/Caddyfile
docker run --rm -v "$PWD/web/Caddyfile.public:/etc/caddy/Caddyfile:ro" presentcards-web-test caddy validate --config /etc/caddy/Caddyfile
net="pc-test-$$"
docker network create "$net" >/dev/null
trap 'docker rm -fv "$net-public-web" "$net-public-api" "$net-private-api" "$net" >/dev/null 2>&1 || true; docker network rm "$net" >/dev/null' EXIT
DB_PASSWORD="$(openssl rand -hex 32)"
SECRET_KEY="$(openssl rand -hex 48)"
PUBLIC_DB_PASSWORD="$(openssl rand -hex 32)"
export DB_PASSWORD SECRET_KEY
docker run -d --name "$net" --network "$net" --network-alias db -e POSTGRES_PASSWORD="$DB_PASSWORD" -e POSTGRES_USER=cards postgres:17-alpine >/dev/null
for _ in $(seq 1 60); do
 docker exec "$net" pg_isready -h 127.0.0.1 -U cards >/dev/null && break
 sleep 1
done
docker run --rm --network "$net" -e DOMAIN=localhost -e DB_PASSWORD -e SECRET_KEY presentcards-test python -m django test
export PUBLIC_CARD_ORIGIN=https://cards.example.com:8443
export PUBLIC_CARD_OLD_ORIGINS=https://old.example.com:8443
# The public service with its own role, as in a new installation.
echo "CREATE ROLE cards_public LOGIN PASSWORD '$PUBLIC_DB_PASSWORD'" | docker exec -i "$net" psql -q -U cards -v ON_ERROR_STOP=1
docker run --rm --network "$net" -e DOMAIN=cards.example.com -e DB_PASSWORD -e SECRET_KEY presentcards-test python -m django migrate --noinput
docker run -d --name "$net-private-api" --network "$net" --network-alias private-api -e DOMAIN=cards.example.com -e DB_PASSWORD -e SECRET_KEY -e PUBLIC_CARD_ORIGIN presentcards-test >/dev/null
docker run -d --name "$net-public-api" --network "$net" --network-alias public-api -e DOMAIN=cards.example.com -e DB_USER=cards_public -e DB_PASSWORD="$PUBLIC_DB_PASSWORD" -e SECRET_KEY -e PUBLIC_CARD_ORIGIN -e PUBLIC_CARD_OLD_ORIGINS -e DJANGO_SETTINGS_MODULE=public_settings presentcards-test >/dev/null
docker run -d --name "$net-public-web" --network "$net" --network-alias public-web -v "$PWD/web/Caddyfile.public:/etc/caddy/Caddyfile:ro" presentcards-web-test >/dev/null
docker run --rm --network "$net" -e DOMAIN=cards.example.com -e DB_PASSWORD -e SECRET_KEY -v "$PWD/scripts/test_public_gateway.py:/check.py:ro" presentcards-test python -c 'exec(compile(open("/check.py").read(), "/check.py", "exec"))'

docker run --rm --network "$net" -v "$PWD/scripts/check_slow_requests.py:/check.py:ro" presentcards-test python /check.py public-web cards.example.com /api/card https://cards.example.com:8443
docker run --rm --network "$net" -v "$PWD/scripts/check_public_login_http.py:/check.py:ro" presentcards-test python /check.py cards.example.com http://private-api:8000 http://public-web
