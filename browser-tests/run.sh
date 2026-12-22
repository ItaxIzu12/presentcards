#!/bin/sh
# Starts a disposable copy of Sealday, runs the browser tests against it and
# removes it again. Invented people only, no worker and no real push.
#   sh browser-tests/run.sh                    everything
#   sh browser-tests/run.sh card.spec.ts --ui  arguments go to Playwright
set -eu
cd "$(dirname "$0")/.."
docker build -q -t presentcards-test ./api >/dev/null
docker build -q -t presentcards-web-test ./web >/dev/null
net="pc-browser-$$"
docker network create "$net" >/dev/null
trap 'docker rm -fv "$net-tls" "$net-public-web" "$net-public-api" "$net-web" "$net-api" "$net-db" >/dev/null 2>&1 || true; docker network rm "$net" >/dev/null' EXIT
trap 'exit 130' INT TERM
DB_PASSWORD="$(openssl rand -hex 32)"
SECRET_KEY="$(openssl rand -hex 48)"
DOMAIN=localhost
PUBLIC_CARD_ORIGIN=https://localhost:18444
export DB_PASSWORD SECRET_KEY DOMAIN PUBLIC_CARD_ORIGIN
docker run -d --name "$net-db" --network "$net" --network-alias db -e POSTGRES_PASSWORD="$DB_PASSWORD" -e POSTGRES_USER=cards postgres:17-alpine >/dev/null
for _ in $(seq 1 60); do
 docker exec "$net-db" pg_isready -h 127.0.0.1 -U cards >/dev/null && break
 sleep 1
done
app() {
 docker run --network "$net" -e DOMAIN -e DB_PASSWORD -e SECRET_KEY -e PUBLIC_CARD_ORIGIN "$@"
}
app --rm presentcards-test python -m django migrate --noinput -v 0
app -d --name "$net-api" --network-alias api presentcards-test >/dev/null
app -d --name "$net-public-api" --network-alias public-api -e DJANGO_SETTINGS_MODULE=public_settings presentcards-test >/dev/null
# The same two web servers as on the server. The second one gets HTTPS from a
# small proxy here, where Tailscale Funnel provides it in production.
docker run -d --name "$net-web" --network "$net" -e DOMAIN -p 127.0.0.1:18443:443 presentcards-web-test >/dev/null
docker run -d --name "$net-public-web" --network "$net" --network-alias public-web -v "$PWD/web/Caddyfile.public:/etc/caddy/Caddyfile:ro" presentcards-web-test >/dev/null
docker run -d --name "$net-tls" --network "$net" -p 127.0.0.1:18444:443 presentcards-web-test \
 caddy reverse-proxy --from https://localhost:443 --to public-web:80 --internal-certs >/dev/null
for url in https://localhost:18443/api/csrf https://localhost:18444/api/csrf; do
 tries=0
 until curl -ksf -o /dev/null "$url"; do
  tries=$((tries + 1))
  if [ "$tries" -ge 60 ]; then
   echo "Nicht erreichbar: $url" >&2
   docker logs --tail 20 "$net-api" >&2
   docker logs --tail 20 "$net-tls" >&2
   exit 1
  fi
  sleep 0.5
 done
done
cd browser-tests
SEALDAY_API_CONTAINER="$net-api" npx playwright test "$@"
