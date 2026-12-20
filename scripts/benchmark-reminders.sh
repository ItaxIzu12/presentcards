#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

# Reuse images only. A Docker build would run outside the benchmark quotas.
case "${1:-}" in
  "") api_image=$(docker compose images -q api | head -n 1) ;;
  --local-image) api_image=sealday-load-test:latest ;;
  *) echo "Usage: $0 [--local-image]" >&2; exit 2 ;;
esac
if [ -z "$api_image" ]; then
  echo "Kein API-Image gefunden. Starte den Test im laufenden Compose-Projekt." >&2
  exit 1
fi
docker image inspect "$api_image" postgres:17-alpine >/dev/null

# Fail closed if Docker or the host ignored CPU or memory controls.
check_limits='
  set -eu
  workdir=$PWD
  cd /sys/fs/cgroup
  read -r quota period < cpu.max
  if [ "$quota" = max ] || [ "$((quota * 2))" -ne "$period" ] ||
     [ "$(cat memory.max)" != 536870912 ]; then
    echo "CPU- oder RAM-Limit nicht aktiv. Test abgebrochen." >&2
    exit 1
  fi
  echo "Limit aktiv: 0,5 CPU / 512 MiB RAM"
  cd "$workdir"
'
net="sealday-load-$(openssl rand -hex 8)"
docker network create --internal "$net" >/dev/null
cleanup() {
  docker rm -fv "$net-runner" "$net" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP

DB_PASSWORD=$(openssl rand -hex 24)
export DB_PASSWORD
limited_run() {
  docker run --pull=never --network "$net" --cpus=0.5 \
    --memory=512m --memory-swap=512m "$@"
}
limited_run --name "$net" --network-alias db -e POSTGRES_USER=cards \
  -e POSTGRES_PASSWORD="$DB_PASSWORD" -d postgres:17-alpine >/dev/null
docker exec "$net" sh -c "$check_limits"
for i in $(seq 1 40); do
  if docker exec "$net" pg_isready -h 127.0.0.1 -U cards >/dev/null; then break; fi
  if [ "$i" = 40 ]; then echo "Testdatenbank nicht bereit." >&2; exit 1; fi
  sleep 1
done
limited_run --name "$net-runner" --rm -i -e SEALDAY_BENCHMARK=isolated \
  -e DB_PASSWORD -e SECRET_KEY=synthetic -e DOMAIN=localhost -e PYTHONPATH=/app \
  "$api_image" sh -c "$check_limits
  exec python -" < scripts/benchmark_reminders.py
