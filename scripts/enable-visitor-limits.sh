#!/usr/bin/env bash
# Count request limits per visitor instead of for everyone behind Tailscale.
# Also makes Caddy wait for the whole request, so that stalled senders do not
# block the app. Can be run again at any time.
# Changes only .private/Caddyfile and restarts the two web servers. Tailscale,
# keys and passwords stay as they are. Undone automatically if the check fails.
#
#   sudo bash scripts/enable-visitor-limits.sh
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077

file=.private/Caddyfile
[ -f "$file" ] || { echo "Abbruch: $file fehlt."; exit 1; }
# The address may only be trusted while nothing but this computer reaches the ports.
docker compose --profile public-cards config --format json | python3 scripts/check_private_config.py
host=$(tailscale status --json | python3 -c 'import json,sys; print(json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))')
[ -n "$host" ] || { echo "Abbruch: Tailscale-Name fehlt."; exit 1; }
docker compose exec -T api python -c 'from cards.limit import bucket' 2>/dev/null \
  || { echo "Abbruch: Zuerst die neue Version installieren."; exit 1; }

backup=".private/Caddyfile.$(date +%Y%m%d-%H%M%S)"
new=$(mktemp)
trap 'rm -f "$new"' EXIT
cp -p "$file" "$backup"
python3 scripts/trust_proxy.py < "$file" > "$new"
docker compose run --rm --no-deps -T web caddy validate --adapter caddyfile --config /dev/stdin < "$new" >/dev/null 2>&1 \
  || { echo "Abbruch: Caddy lehnt die neue Konfiguration ab. Nichts geändert."; exit 1; }

services=(web)
active=$(docker compose config --services)
grep -qx public-web <<< "$active" && services+=(public-web)
restart() { docker compose up -d --no-deps --no-build --force-recreate "${services[@]}" >/dev/null 2>&1; }

# This computer visits its own address. The limit must be counted for its
# Tailscale address, not for the web server's neighbour.
counted() {
  local api=$1 url=$2
  curl --silent --show-error --fail --retry 15 --retry-all-errors --retry-delay 1 "$url/api/csrf" -o /dev/null || return 1
  # shellcheck disable=SC2046 # one argument per address
  docker compose exec -T "$api" python - $(tailscale ip) <<'PY'
import sys, time, django
django.setup()
from cards.limit import bucket, visitor
from cards.models import Bucket
minute = int(time.time()) // 60
keys = [bucket("all", visitor(ip), m) for ip in sys.argv[1:] for m in (minute, minute - 1)]
sys.exit(0 if Bucket.objects.filter(key__in=keys).exists() else 1)
PY
}

# Write into the existing file: Docker has mounted this one, not its name.
cat "$new" > "$file"
if restart && counted api "https://$host" \
    && { [ "${#services[@]}" = 1 ] || counted public-api "https://$host:8443"; }; then
  echo "Geprüft: Die Limits zählen je Besucher, und langsame Anfragen halten die App nicht auf. Vorherige Datei: $backup"
else
  cat "$backup" > "$file"
  restart || true
  echo "Abbruch: Die Besucheradresse kommt nicht an. Die vorherige Konfiguration ist wieder aktiv."
  exit 1
fi
