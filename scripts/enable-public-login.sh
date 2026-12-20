#!/bin/bash
# Explicit opt-in: make the existing login reachable without a Tailscale client.
set -euo pipefail
cd "$(dirname "$0")/.."
for file in .env compose.override.yaml .private/private_settings.py .private/Caddyfile; do
  test -f "$file" || { echo "Abbruch: $file fehlt."; exit 1; }
done
sudo -v
host=$(tailscale status --json | python3 -c '
import json,sys
s=json.load(sys.stdin)
if s.get("BackendState") != "Running": raise SystemExit("Tailscale ist nicht verbunden.")
host=s["Self"]["DNSName"].rstrip(".")
if not host.endswith(".ts.net"): raise SystemExit("Tailscale-DNS-Name fehlt.")
print(host)
')
# Require the existing family-card endpoint, and refuse unrelated proxy paths.
tailscale serve status --json | python3 scripts/check_tailscale_login.py "$host"
sudo docker compose --profile public-cards config --format json | python3 scripts/check_private_config.py > /dev/null
echo "Transport geprüft: Dienste nur lokal gebunden; Karten-Dienst getrennt."

umask 077
backup_dir="$HOME/presentcards-backups/public-login-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup_dir"
# shellcheck disable=SC2024 # the dump belongs to the user, not root
sudo docker compose exec -T db pg_dump -U postgres -Fc cards > "$backup_dir/cards.dump"
sudo docker compose exec -T db pg_restore --list < "$backup_dir/cards.dump" > /dev/null
sudo tar -czf "$backup_dir/config.tar.gz" .env .private compose.override.yaml
git rev-parse HEAD > "$backup_dir/git-commit.txt"
tailscale serve status --json > "$backup_dir/tailscale-serve.json"
echo "Sicherung erstellt: $backup_dir"

# No settings, passwords, database schema or card links need changing.
# Inspect the actual running service rather than assuming the local override is safe.
sudo docker compose exec -T api python - "$host" <<'PY'
import sys, django
django.setup()
from django.conf import settings as s
from django.contrib.auth.models import User
host = sys.argv[1]
assert not s.DEBUG, 'DEBUG muss deaktiviert sein.'
assert s.ROOT_URLCONF == 'cards.views', 'Unerwartete Verwaltungsrouten.'
assert s.SECURE_SSL_REDIRECT and s.SESSION_COOKIE_SECURE and s.CSRF_COOKIE_SECURE, 'HTTPS-/Cookie-Schutz fehlt.'
assert s.SESSION_COOKIE_HTTPONLY and s.SESSION_COOKIE_SAMESITE == 'Strict', 'Sitzungsschutz fehlt.'
assert s.SECURE_PROXY_SSL_HEADER == ('HTTP_X_FORWARDED_PROTO', 'https'), 'HTTPS-Proxy nicht konfiguriert.'
assert host in s.ALLOWED_HOSTS and '*' not in s.ALLOWED_HOSTS, 'Hostfreigabe prüfen.'
assert s.PUBLIC_CARD_ORIGIN == 'https://' + host + ':8443', 'Öffentliche Kartenadresse fehlt.'
for middleware in ('cards.limit.Limit', 'django.middleware.csrf.CsrfViewMiddleware',
                   'django.contrib.sessions.middleware.SessionMiddleware',
                   'django.contrib.auth.middleware.AuthenticationMiddleware'):
    assert middleware in s.MIDDLEWARE, 'Schutz fehlt: ' + middleware
assert any(u.has_usable_password() for u in User.objects.filter(is_active=True)), 'Kein aktives Konto mit Passwort vorhanden.'
print('Anmeldeschutz geprüft: HTTPS, sichere Sitzung, CSRF und begrenzte Anmeldeversuche.')
PY
python3 scripts/check_public_login_http.py "$host"

# This deliberately changes ONLY port 443 from private Serve to public Funnel.
# The family-card listener on 8443 is untouched. Re-running is safe.
echo 'Jetzt wird die Anmeldeseite auf Port 443 öffentlich erreichbar. Daten erfordern weiterhin eine Anmeldung.'
restore_private() {
  trap - ERR INT TERM
  echo 'Aktivierung nicht vollständig bestätigt. Stelle Port 443 wieder auf privaten Zugang zurück.' >&2
  if sudo tailscale serve --bg --https=443 http://127.0.0.1:8080 &&
      tailscale serve status --json | python3 scripts/check_tailscale_split.py "$host" --enabled; then
    echo 'Bestätigt: Verwaltung wieder privat; Familienkarten weiterhin öffentlich.' >&2
  else
    echo 'Rückstellung nicht bestätigt: tailscale serve status prüfen.' >&2
  fi
  exit 1
}
trap restore_private ERR INT TERM
sudo tailscale funnel --bg --https=443 http://127.0.0.1:8080
tailscale serve status --json | python3 scripts/check_tailscale_login.py "$host" --enabled
python3 scripts/check_public_login_http.py "$host"
trap - ERR INT TERM
echo "Anmeldung ohne Tailscale: https://$host"
echo "Familienkarten unverändert: https://$host:8443/#c/…"
echo 'Zum Abschluss ohne Tailscale im privaten Browserfenster anmelden und einen vollständigen Kartenlink testen.'
