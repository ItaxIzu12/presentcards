#!/usr/bin/env bash
# Test installation of Sealday next to the live one. Needs a clone of its own,
# see TESTUMGEBUNG.md. Run as a normal user; it asks for sudo where needed.
#
#   bash scripts/staging.sh start [BRANCH]   build and start, optionally another branch
#   bash scripts/staging.sh public           reachable without Tailscale, port 10000
#   bash scripts/staging.sh private          back to Tailscale only
#   bash scripts/staging.sh status
#   bash scripts/staging.sh logs
#   bash scripts/staging.sh stop             keeps the data
#   bash scripts/staging.sh reset            deletes the test data
set -euo pipefail
cd "$(dirname "$0")/.."

fail() { echo "Abbruch: $*" >&2; exit 1; }

docker_() {
  if docker info >/dev/null 2>&1; then docker "$@"; else sudo docker "$@"; fi
}
# Files and project are always named, whatever the shell or .env says.
dc() { docker_ compose -p sealday-staging -f compose.yaml -f compose.staging.yaml "$@"; }

guard() {
  if [ -e compose.override.yaml ] || [ -e .private ]; then
    fail "Das ist der Ordner der echten Installation. Die Testumgebung braucht einen eigenen."
  fi
  if [ -e .env ] && ! grep -qx 'SEALDAY_STAGING=1' .env; then
    fail "Die .env in diesem Ordner gehört nicht zur Testumgebung."
  fi
}

find_host() {
  command -v tailscale >/dev/null || fail "Tailscale fehlt auf diesem Rechner."
  host=$(tailscale status --json | python3 -c 'import json,sys; print(json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))')
  [ -n "$host" ] || fail "Der Tailscale-Name fehlt."
}

switch_branch() {
  [ -z "$(git status --porcelain --untracked-files=no)" ] || fail "In diesem Ordner gibt es geänderte Dateien."
  git fetch --prune origin
  git rev-parse -q --verify "refs/remotes/origin/$1" >/dev/null || fail "Den Branch $1 gibt es auf GitHub nicht."
  git cat-file -e "origin/$1:scripts/staging.sh" 2>/dev/null \
    || fail "Der Branch $1 kennt die Testumgebung noch nicht. Zuerst main in ihn übernehmen."
  git checkout -q --detach "origin/$1"
}

create_env() {
  [ ! -e .env ] || return 0
  echo "Eigene Schlüssel und Passwörter für die Testumgebung erzeugen"
  local tmp
  tmp=$(mktemp)
  docker_ build -q -t sealday-staging-init ./api >/dev/null
  # Fresh keys: a card link or push subscription from here is worthless there.
  docker_ run --rm sealday-staging-init python init.py "$host" staging@example.com > "$tmp"
  [ "$(wc -l < "$tmp")" -eq 8 ] || { rm -f "$tmp"; fail "Die Schlüssel ließen sich nicht erzeugen."; }
  {
    echo "SEALDAY_STAGING=1"
    cat "$tmp"
    echo "PUBLIC_CARD_ORIGIN=https://$host:9444"
    # So that a plain "docker compose" in this folder means the test, too.
    echo "COMPOSE_PROJECT_NAME=sealday-staging"
    echo "COMPOSE_FILE=compose.yaml:compose.staging.yaml"
    echo "COMPOSE_PROFILES=public-cards"
  } | (umask 077; cat > .env)
  rm -f "$tmp"
}

check() { dc config --format json | python3 scripts/check_staging_config.py; }

check_serve() { tailscale serve status --json | python3 scripts/check_staging_serve.py "$host" "$1"; }

# Remembered in .env, because card links have to name the address in use.
mode() { if grep -q '^PUBLIC_CARD_ORIGIN=.*:10000$' .env; then echo public; else echo private; fi; }

set_card_port() {
  local text
  text=$(sed "s|^PUBLIC_CARD_ORIGIN=.*|PUBLIC_CARD_ORIGIN=https://$host:$1|" .env)
  (umask 077; printf '%s\n' "$text" > .env)
}

# The worker does not react to a stop signal; a lost attempt is repeated.
up() { dc up -d --timeout 2 --wait --wait-timeout 180 db api worker web public-api public-web; }

addresses() {
  echo "Testumgebung: https://$host:9443 (mit Tailscale)"
  if [ "$(mode)" = public ]; then
    echo "ÖFFENTLICH:   https://$host:10000 (ohne Tailscale)"
    echo "Wieder privat: bash scripts/staging.sh private"
  fi
}

make_public() {
  check_serve before
  [ "$(accounts)" != 0 ] || fail "Zuerst ein Konto anlegen: bash scripts/staging.sh start"
  sudo tailscale funnel --bg --https=10000 http://127.0.0.1:8090
  check_serve public
  # Only now: card links must not name an address that does not work.
  set_card_port 10000
  up
  addresses
}

make_private() {
  # The address goes first, whatever happens afterwards.
  if [ "$(mode)" = public ] || ! check_serve private >/dev/null 2>&1; then
    check_serve before >/dev/null
    sudo tailscale funnel --https=10000 off
  fi
  check_serve private
  set_card_port 9444
  up
  addresses
}

publish() {
  check_serve before
  sudo tailscale serve --bg --https=9443 http://127.0.0.1:8090 >/dev/null
  sudo tailscale serve --bg --https=9444 http://127.0.0.1:8091 >/dev/null
  check_serve "$(mode)"
}

accounts() {
  dc exec -T api python -c 'import wsgi; from django.contrib.auth.models import User; print(User.objects.count())' < /dev/null
}

start() {
  find_host
  create_env
  check
  # Read by other users inside the containers, even after a clone with umask 077.
  chmod a+r staging/settings.py db-init.sh
  dc build
  up
  publish
  if [ "$(accounts)" = 0 ]; then
    if [ -t 0 ]; then
      echo "Konto für die Testumgebung anlegen (nicht das Passwort der echten App verwenden):"
      dc exec api python -m django createsuperuser --email ""
      dc exec -T api python - < staging/seed.py
    else
      echo "Noch kein Konto. Den Befehl in einem Terminal erneut ausführen."
    fi
  fi
  addresses
  echo "Stand: $(git log -1 --format='%h %s' 2>/dev/null || echo unbekannt)"
}

main() {
  guard
  case "${1:-}" in
    start)
      if [ -n "${2:-}" ]; then
        switch_branch "$2"
        # Continue with the script of that branch.
        exec bash scripts/staging.sh start
      fi
      start ;;
    public|private|status|logs|stop|reset)
      [ -e .env ] || fail "Hier ist noch keine Testumgebung eingerichtet."
      check >/dev/null
      case "$1" in
        public) find_host; make_public ;;
        private) find_host; make_private ;;
        status) find_host; dc ps -a; addresses; git log -1 --format='Stand: %h %s' ;;
        logs) dc logs --tail 80 api worker ;;
        stop) dc stop ;;
        reset)
          read -rp "Alle Daten der Testumgebung löschen? Zum Fortfahren LEEREN eingeben: " answer
          [ "$answer" = LEEREN ] || fail "Nichts verändert."
          dc down -v
          echo "Geleert. Neu anlegen mit: bash scripts/staging.sh start" ;;
      esac ;;
    *) fail "Aufruf: bash scripts/staging.sh start [BRANCH] | public | private | status | logs | stop | reset" ;;
  esac
}
# Read completely before running: "start BRANCH" replaces this file.
main "$@"; exit