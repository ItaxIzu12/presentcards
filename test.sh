#!/bin/sh
set -eu
cd "$(dirname "$0")"
docker build -t presentcards-test ./api
docker build -t presentcards-web-test ./web
docker run --rm -e DOMAIN=localhost presentcards-web-test caddy validate --config /etc/caddy/Caddyfile
net="pc-test-$$"
docker network create "$net" >/dev/null
trap 'docker rm -fv "$net" >/dev/null 2>&1 || true; docker network rm "$net" >/dev/null' EXIT
export DB_PASSWORD=$(openssl rand -hex 32)
export SECRET_KEY=$(openssl rand -hex 48)
docker run -d --name "$net" --network "$net" --network-alias db -e POSTGRES_PASSWORD="$DB_PASSWORD" -e POSTGRES_USER=cards postgres:17-alpine >/dev/null
for t in $(seq 1 60); do
 docker exec "$net" pg_isready -h 127.0.0.1 -U cards >/dev/null && break
 sleep 1
done
docker run --rm --network "$net" -e DOMAIN=localhost -e DB_PASSWORD -e SECRET_KEY presentcards-test python -m django test
