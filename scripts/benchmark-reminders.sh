#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
docker build -t sealday-load-test ./api
net="sealday-load-$$"
docker network create --internal "$net" >/dev/null
trap 'docker rm -fv "$net" >/dev/null; docker network rm "$net" >/dev/null' EXIT
export DB_PASSWORD=$(openssl rand -hex 24)
docker run --name "$net" --network "$net" --network-alias db -e POSTGRES_USER=cards -e POSTGRES_PASSWORD="$DB_PASSWORD" -d postgres:17-alpine >/dev/null
for i in $(seq 1 40); do
 docker exec "$net" pg_isready -h 127.0.0.1 -U cards >/dev/null && break
 sleep 1
done
docker run --rm --network "$net" -e SEALDAY_BENCHMARK=isolated -v "$PWD/scripts/benchmark_reminders.py:/bench.py:ro" -e DB_PASSWORD -e SECRET_KEY=synthetic -e DOMAIN=localhost -e PYTHONPATH=/app sealday-load-test python /bench.py
