#!/bin/sh
# Starts the test installation from a disposable copy with a simulated Tailscale and
# checks that it stays apart from a live one. Invented people, no device.
#   sh scripts/test_staging.sh
set -eu
cd "$(dirname "$0")/.."
if [ -n "$(docker volume ls -q --filter label=com.docker.compose.project=sealday-staging)" ]; then
  echo "Auf diesem Rechner gibt es schon eine Testumgebung. Der Test würde sie löschen." >&2
  exit 1
fi
dir="$(cd "$(mktemp -d)" && pwd -P)"
bin="$(mktemp -d)"
chmod 755 "$dir"
tar --exclude node_modules --exclude dist --exclude out --exclude '.env*' --exclude .private -cf - \
  compose.yaml compose.staging.yaml db-init.sh api web scripts staging | tar -C "$dir" -xf -
# Docker Desktop on a Mac does not run it otherwise.
chmod 755 "$dir/db-init.sh"
dc() { (cd "$dir" && docker compose "$@"); }
cleanup() {
  [ ! -e "$dir/.env" ] || dc down -v --rmi local >/dev/null 2>&1 || true
  docker image rm sealday-staging-init >/dev/null 2>&1 || true
  rm -rf "$dir" "$bin"
}
trap cleanup EXIT
trap 'exit 130' INT TERM
ok() { echo "ok: $1"; }
fail() { echo "FEHLER: $1" >&2; exit 1; }
# Only keeps the settings the real one would show; nothing gets reachable.
cat > "$bin/tailscale" <<'PY'
#!/usr/bin/env python3
import json, pathlib, sys
path = pathlib.Path(__file__).with_name("serve.json")
config = json.loads(path.read_text()) if path.exists() else {"TCP": {}, "Web": {}, "AllowFunnel": {}}
args = sys.argv[1:]
if args[0] == "status":
    print(json.dumps({"Self": {"DNSName": "localhost."}}))
elif args == ["serve", "status", "--json"]:
    print(json.dumps(config))
else:
    port = next(a for a in args if a.startswith("--https=")).split("=")[1]
    name = "localhost:" + port
    config["AllowFunnel"].pop(name, None)
    if args[-1] == "off":
        del config["TCP"][port], config["Web"][name]
    else:
        config["TCP"][port] = {"HTTPS": True}
        config["Web"][name] = {"Handlers": {"/": {"Proxy": args[-1]}}}
        if args[0] == "funnel":
            config["AllowFunnel"][name] = True
    path.write_text(json.dumps(config))
PY
printf '#!/bin/sh\nexec "$@"\n' > "$bin/sudo"
chmod 755 "$bin/tailscale" "$bin/sudo"
PATH="$bin:$PATH"
export PATH
staging() { bash "$dir/scripts/staging.sh" "$@" < /dev/null; }

mkdir "$dir/.private"
! staging start 2>/dev/null || fail "startet im Ordner der echten Installation"
rmdir "$dir/.private"
echo "DOMAIN=live.example.com" > "$dir/.env"
! staging start 2>/dev/null || fail "startet mit einer fremden .env"
rm "$dir/.env"
ok "weigert sich im Ordner der echten Installation"

staging start
! staging public 2>/dev/null || fail "wird ohne Konto öffentlich"
keys="$(cat "$dir/.env")"
staging start >/dev/null
[ "$keys" = "$(cat "$dir/.env")" ] || fail "zweiter Start ändert die Schlüssel"
ok "startet, auch ein zweites Mal mit denselben Schlüsseln"

# A plain "docker compose" in this folder must mean the test installation, too.
dc config --format json | python3 scripts/check_staging_config.py

cookies="$(curl -fsS -D - -o /dev/null http://localhost:8090/api/csrf)"
echo "$cookies" | grep -qi 'set-cookie: sealday_staging_csrf=' || fail "eigener Cookie-Name fehlt"
curl -fsS --compressed http://localhost:8090/style.css | grep -q staging-mark || fail "Kennzeichnung fehlt"
curl -fsS http://localhost:8090/manifest.webmanifest | grep -q '"Sealday Test"' || fail "App-Name nicht gekennzeichnet"
curl -fsS http://localhost:8091/ | grep -q '<title>Test: ' || fail "Kartenseite nicht gekennzeichnet"
dc restart web >/dev/null 2>&1
for _ in $(seq 1 30); do curl -fs -o /dev/null http://localhost:8090/ && break; sleep 1; done
[ "$(curl -fsS http://localhost:8090/style.css | grep -c staging-mark)" = 1 ] || fail "Kennzeichnung nach Neustart doppelt"
ok "eigene Cookies, sichtbar als Test gekennzeichnet"

code="$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8091/api/state)"
[ "$code" = 404 ] || fail "Kartendienst liefert die Verwaltung aus ($code)"
ok "Kartendienst ohne Verwaltung"

! dc exec -T api python - < staging/seed.py >/dev/null 2>&1 || fail "legt Personen ohne Konto an"
dc exec -T api python -c 'import wsgi; from django.contrib.auth.models import User; User.objects.create_superuser("erfunden", password=None)' < /dev/null
dc exec -T api python - < staging/seed.py
dc exec -T api python - < staging/seed.py | grep -q "nichts angelegt" || fail "legt Personen doppelt an"
ok "erfundene Personen"

origin() { dc exec -T api python -c 'import os; print(os.environ["PUBLIC_CARD_ORIGIN"])' < /dev/null; }
keys="$(grep -v '^PUBLIC_CARD_ORIGIN=' "$dir/.env")"
staging public >/dev/null 2>&1 || fail "lässt sich nicht öffentlich schalten"
grep -q '"localhost:10000": true' "$bin/serve.json" || fail "Port 10000 ist nicht öffentlich"
[ "$(origin)" = https://localhost:10000 ] || fail "Kartenlinks nennen nicht die öffentliche Adresse"
staging start | grep -q 'ÖFFENTLICH' || fail "Start zeigt nicht, dass die Testumgebung öffentlich ist"
staging private >/dev/null 2>&1 || fail "lässt sich nicht wieder privat schalten"
! grep -q ':10000' "$bin/serve.json" || fail "bleibt öffentlich"
[ "$(origin)" = https://localhost:9444 ] || fail "Kartenlinks nennen noch die öffentliche Adresse"
[ "$keys" = "$(grep -v '^PUBLIC_CARD_ORIGIN=' "$dir/.env")" ] || fail "Umschalten ändert andere Einstellungen"
ok "öffentlich und wieder privat"

bash "$dir/scripts/staging.sh" reset < /dev/null >/dev/null 2>&1 && fail "leert ohne Bestätigung"
echo LEEREN | bash "$dir/scripts/staging.sh" reset >/dev/null 2>&1
[ -z "$(docker volume ls -q --filter label=com.docker.compose.project=sealday-staging)" ] || fail "Daten nach dem Leeren noch da"
ok "Leeren nur mit Bestätigung"
