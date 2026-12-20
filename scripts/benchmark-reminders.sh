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
# Sample inside each container so Docker Desktop and native Linux use the
# same counters. Files live only in the disposable container layers.
monitor=$(cat <<'SH'
set -eu
cd /sys/fs/cgroup
while :; do
  read -r seconds rest < /proc/uptime
  read -r key usage < cpu.stat
  [ "$key" = usage_usec ]
  read -r ram < memory.current
  echo "$seconds $usage $ram" >> /tmp/bench.samples
  [ ! -f /tmp/bench.stop ] || break
  sleep 0.25
done
source_label=Stichprobe
peak=0
if [ -r memory.peak ]; then
  read -r peak < memory.peak
  source_label=memory.peak
fi
awk -v label="$1" -v peak="$peak" -v source_label="$source_label" '
  NR > 1 {
    if ($1 <= t || $2 < u) exit 1
    cpu = ($2-u) / (($1-t)*10000)
    if (cpu > highest) highest = cpu
  }
  { t=$1; u=$2; if ($3 > peak) peak=$3 }
  END {
    if (NR < 2) exit 1
    printf "%s | CPU-Maximum %.1f %% | RAM-Maximum %.1f MiB (%s)\n", label, highest, peak/1048576, source_label
  }
' /tmp/bench.samples > /tmp/bench.result
mv /tmp/bench.result /tmp/bench.done
SH
)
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
docker exec -d "$net" sh -c "$monitor" sh Testdatenbank
for i in $(seq 1 40); do
  if docker exec "$net" pg_isready -h 127.0.0.1 -U cards >/dev/null; then break; fi
  if [ "$i" = 40 ]; then echo "Testdatenbank nicht bereit." >&2; exit 1; fi
  sleep 1
done
limited_run --name "$net-runner" --rm -i -e SEALDAY_BENCHMARK=isolated \
  -e DB_PASSWORD -e SECRET_KEY=synthetic -e DOMAIN=localhost -e PYTHONPATH=/app \
  "$api_image" sh -c "$check_limits"'
  sh -c "$1" sh Testprozess &
  sampler=$!
  python -
  touch /tmp/bench.stop
  wait "$sampler"
  echo "Spitzenwerte des Lasttests (100 % CPU = ein Kern)"
  cat /tmp/bench.done' sh "$monitor" < scripts/benchmark_reminders.py
docker exec "$net" sh -ec '
  touch /tmp/bench.stop
  for i in $(seq 1 50); do
    if [ -f /tmp/bench.done ]; then cat /tmp/bench.done; exit 0; fi
    sleep 0.1
  done
  echo "Messung der Testdatenbank fehlgeschlagen." >&2
  exit 1
'
