#!/bin/bash
# Run on the GEEKOM, from its existing authenticated SSH terminal.
set -euo pipefail
cd "$(dirname "$0")/.."

for file in .env compose.override.yaml .private/private_settings.py .private/Caddyfile; do
  test -f "$file" || { echo "Abbruch: $file fehlt. Bestehende private Installation erforderlich."; exit 1; }
done
command -v tailscale >/dev/null
command -v python3 >/dev/null
command -v curl >/dev/null
sudo -v

host=$(tailscale status --json | python3 -c '
import json,sys
s=json.load(sys.stdin)
if s.get("BackendState") != "Running": raise SystemExit("Tailscale ist nicht verbunden.")
host=s["Self"]["DNSName"].rstrip(".")
if not host.endswith(".ts.net"): raise SystemExit("Tailscale-DNS-Name fehlt.")
print(host)
')
origin="https://$host:8443"
tailscale serve status --json | python3 scripts/check_tailscale_split.py "$host"

# Preflight uses dummy values only for the two newly added deployment options.
# No credentials or expanded configuration are printed or stored here.
sudo env PUBLIC_CARD_ORIGIN="$origin" COMPOSE_PROFILES=public-cards \
  docker compose config --format json | python3 scripts/check_private_config.py

umask 077
backup_dir="$HOME/presentcards-backups/public-cards-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup_dir"
# shellcheck disable=SC2024 # the dump belongs to the user, not root
sudo docker compose exec -T db pg_dump -U postgres -Fc cards > "$backup_dir/cards.dump"
sudo docker compose exec -T db pg_restore --list < "$backup_dir/cards.dump" > /dev/null
tar -czf "$backup_dir/config.tar.gz" .env .private compose.override.yaml
git rev-parse HEAD > "$backup_dir/git-commit.txt"
tailscale serve status --json > "$backup_dir/tailscale-serve.json"
echo "Sicherung erstellt: $backup_dir (enthält vertrauliche Konfiguration)."

python3 - "$origin" <<'PY'
import pathlib, re, sys
path = pathlib.Path(".env")
lines = path.read_text().splitlines()
profiles = []
for line in lines:
    if line.startswith("COMPOSE_PROFILES="):
        profiles += line.split("=", 1)[1].strip().strip('"\'').split(",")
profiles = list(dict.fromkeys([p for p in profiles if p] + ["public-cards"]))
lines = [line for line in lines if not re.match(r"(?:PUBLIC_CARD_ORIGIN|COMPOSE_PROFILES)=", line)]
lines += ["PUBLIC_CARD_ORIGIN=" + sys.argv[1], "COMPOSE_PROFILES=" + ",".join(profiles)]
temporary = path.with_name(".env.public-cards-tmp")
temporary.write_text("\n".join(lines) + "\n")
temporary.chmod(0o600)
temporary.replace(path)
PY

sudo docker compose config --format json | python3 scripts/check_private_config.py
sudo docker compose build api worker migrate web public-api public-web
sudo docker compose run --rm --no-deps public-web caddy validate --config /etc/caddy/Caddyfile
sudo docker compose up -d api worker web public-api public-web

curl --silent --show-error --fail --retry 15 --retry-connrefused --retry-delay 1 \
  -H "Host: $host:8443" http://127.0.0.1:8083/ -o /dev/null

# Check the actual running public settings and independently blocked backend routes.
sudo docker compose exec -T public-api python - <<'PY'
import django
django.setup()
from django.conf import settings
from django.test import Client
assert settings.ROOT_URLCONF == "cards.public_urls"
assert "django.contrib.sessions.middleware.SessionMiddleware" not in settings.MIDDLEWARE
assert "django.contrib.auth.middleware.AuthenticationMiddleware" not in settings.MIDDLEWARE
c = Client(HTTP_HOST=settings.ALLOWED_HOSTS[0])
for path in ("/api/state", "/api/login", "/api/save", "/api/delete", "/api/revoke", "/api/device"):
    assert c.get(path, secure=True).status_code == 404, path
print("Öffentliche API geprüft: keine Anmeldung oder Verwaltungsrouten.")
PY

for operation in state login logout save delete revoke device sync disable; do
  for method in GET POST; do
    code=$(curl --silent --show-error -o /dev/null -w '%{http_code}' \
      -X "$method" -H "Host: $host:8443" "http://127.0.0.1:8083/api/$operation")
    test "$code" = 404 || { echo "Abbruch: öffentliche Route /api/$operation nicht gesperrt."; exit 1; }
  done
done
code=$(curl --silent --show-error -o /dev/null -w '%{http_code}' \
  -H "Host: $host:8443" http://127.0.0.1:8083/api/csrf)
test "$code" = 200 || { echo "Abbruch: Karten-API nicht bereit ($code)."; exit 1; }

# Verify the private installation before making anything public.
curl --silent --show-error --fail "https://$host/api/state" -o /dev/null
tailscale serve status --json | python3 scripts/check_tailscale_split.py "$host"

echo "Jetzt wird ausschließlich der geprüfte Karten-Dienst auf Port 8443 veröffentlicht."
echo "Falls Tailscale einen Freigabelink zeigt: im Browser bestätigen."
sudo tailscale funnel --bg --https=8443 http://127.0.0.1:8083
tailscale serve status --json | python3 scripts/check_tailscale_split.py "$host" --enabled
echo "Verwaltung bleibt privat: https://$host"
echo "Öffentliche Kartenadresse: $origin"
echo "App neu laden und die Karte erneut über Teilen versenden. Alte Links ohne :8443 bleiben privat."
