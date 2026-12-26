#!/usr/bin/env bash
# Restore a Sealday backup made by backup.sh.
#
#   restore-backup.sh --test  [ARCHIV]   Probe: in eine Wegwerf-Datenbank, die echte bleibt unberührt
#   restore-backup.sh --live  ARCHIV     Echte Wiederherstellung, überschreibt die laufende Datenbank
#   restore-backup.sh --extract ARCHIV ZIEL   Nur entpacken, etwa für .env nach einem Totalausfall
#
# Without ARCHIV, --test uses the newest backup. The decrypted files stay in a
# private temporary folder and are deleted afterwards; .env and .private are
# never copied over the live ones automatically.
set -euo pipefail
umask 077

CONFIG=${SEALDAY_BACKUP_CONFIG:-/etc/sealday-backup/config}
# shellcheck disable=SC1090
[ -r "$CONFIG" ] && . "$CONFIG"
PROJECT_DIR=${PROJECT_DIR:?PROJECT_DIR fehlt: Ordner mit compose.yaml}
BACKUP_DIR=${BACKUP_DIR:-/var/backups/sealday}
PASSPHRASE_FILE=${PASSPHRASE_FILE:-/etc/sealday-backup/passphrase}
DB_ADMIN=${DB_ADMIN:-postgres}
DB_NAME=${DB_NAME:-cards}

fail() { echo "restore: FEHLER: $*" >&2; exit 1; }

mode=${1:-}
archive=${2:-}
case "$mode" in
  --test) [ -n "$archive" ] || archive=$(ls -1t "$BACKUP_DIR"/sealday-*.tar.gpg 2>/dev/null | head -1) ;;
  --live) [ -n "$archive" ] || fail "Für --live bitte das Archiv ausdrücklich angeben" ;;
  --extract) [ -n "$archive" ] && [ -n "${3:-}" ] || fail "Aufruf: $0 --extract ARCHIV ZIEL" ;;
  *) fail "Aufruf: $0 --test [ARCHIV] | --live ARCHIV | --extract ARCHIV ZIEL" ;;
esac
[ -f "$archive" ] || fail "Archiv nicht gefunden: ${archive:-keins in $BACKUP_DIR}"
if [ -f "$archive.sha256" ]; then
  (cd "$(dirname "$archive")" && sha256sum -c --quiet "$(basename "$archive").sha256") \
    || fail "Prüfsumme stimmt nicht, das Archiv ist beschädigt"
fi

# A passphrase typed in or from a file: after a disk failure the server's
# passphrase file is gone, and the copy from the password manager is needed.
pass_args=(--passphrase-file "$PASSPHRASE_FILE")
if [ ! -s "$PASSPHRASE_FILE" ]; then
  read -rsp "Backup-Passphrase: " phrase; echo
  pass_args=(--passphrase-fd 3)
  exec 3<<<"$phrase"
fi

work=$(mktemp -d)
trap 'rm -rf "$work"; docker rm -f sealday-restore-test >/dev/null 2>&1 || true' EXIT
gpg --batch --quiet --pinentry-mode loopback "${pass_args[@]}" --decrypt "$archive" \
  | tar -C "$work" -xf - || fail "Entschlüsseln fehlgeschlagen (falsche Passphrase?)"
dump="$work/sealday/cards.dump"
[ -s "$dump" ] || fail "Im Archiv fehlt cards.dump"
echo "Archiv: $archive"
echo "Erstellt: $(cat "$work/sealday/created-at.txt" 2>/dev/null || echo unbekannt)," \
     "Code-Stand: $(cat "$work/sealday/git-commit.txt" 2>/dev/null || echo unbekannt)"

if [ "$mode" = --extract ]; then
  [ ! -e "$3" ] || fail "Ziel existiert bereits: $3"
  mkdir -p "$3" && cp -a "$work/sealday/." "$3/"
  echo "Entpackt nach $3 (enthält Geheimnisse aus .env, nach Gebrauch löschen)."
  exit 0
fi

count_sql="SELECT (SELECT count(*) FROM auth_user) || ' Konten, ' || (SELECT count(*) FROM cards_person) || ' Geburtstage'"

if [ "$mode" = --test ]; then
  # In memory and without a network: the image would otherwise put the decrypted
  # data into a Docker volume that stays on the disk after the test.
  docker run -d --rm --name sealday-restore-test --network none \
    --tmpfs /var/lib/postgresql/data -e POSTGRES_PASSWORD=restore-test \
    -e POSTGRES_DB=cards postgres:17-alpine >/dev/null
  for _ in $(seq 30); do
    # Over TCP: during first start a temporary server answers on the socket only
    # and shuts down again.
    docker exec sealday-restore-test pg_isready -h 127.0.0.1 -U postgres -d cards -q 2>/dev/null && break
    sleep 1
  done
  docker exec -i sealday-restore-test pg_restore -U postgres -d cards --no-owner --no-privileges \
    --exit-on-error < "$dump" || fail "Probe-Wiederherstellung fehlgeschlagen"
  echo "Probe erfolgreich: $(docker exec sealday-restore-test psql -U postgres -d cards -tAc "$count_sql")"
  echo "Die laufende Datenbank wurde nicht verändert."
  # check_health.py warns when this gets too old.
  [ ! -w "$BACKUP_DIR" ] || date -u +%Y-%m-%dT%H:%M:%SZ > "$BACKUP_DIR/last-restore-test"
  exit 0
fi

cd "$PROJECT_DIR" || fail "Projektordner nicht gefunden: $PROJECT_DIR"
echo
echo "Achtung: Die laufende Datenbank wird durch diesen Stand ersetzt."
echo "Alles, was seit der Sicherung eingetragen wurde, geht verloren."
[ -s "$PASSPHRASE_FILE" ] || echo "Ohne Passphrase-Datei wird der aktuelle Stand vorher NICHT gesichert."
read -rp "Zum Fortfahren WIEDERHERSTELLEN eingeben: " answer
[ "$answer" = WIEDERHERSTELLEN ] || fail "Abgebrochen, nichts verändert"

# Safety net: the current state is saved first, so a wrong archive can be undone.
if [ -s "$PASSPHRASE_FILE" ]; then
  bash "$(dirname "$0")/backup.sh" || fail "Sicherung des aktuellen Stands fehlgeschlagen, nichts verändert"
fi

# Complete SQL first: a dump that breaks off halfway must never be applied.
# The schema is replaced as a whole. Dropping only what the archive contains
# would leave tables of a newer version behind, and its migrations would fail.
{
  echo 'DROP SCHEMA public CASCADE; CREATE SCHEMA public; GRANT USAGE ON SCHEMA public TO PUBLIC;'
  # Rights are set anew by the migration below. The dump may name a role that
  # does not exist on this server.
  docker compose exec -T db pg_restore --no-privileges -f - < "$dump"
} > "$work/restore.sql" || fail "Der Dump lässt sich nicht lesen, nichts verändert"

# Stop only the app services that actually run; the database stays up.
services=$(docker compose ps --services 2>/dev/null | grep -xE 'api|worker|web|public-api|public-web' | tr '\n' ' ' || true)
# shellcheck disable=SC2086
[ -z "$services" ] || docker compose stop $services
docker compose exec -T db psql -U "$DB_ADMIN" -d "$DB_NAME" -q -o /dev/null \
  -v ON_ERROR_STOP=1 --single-transaction < "$work/restore.sql" || {
    # shellcheck disable=SC2086
    [ -z "$services" ] || docker compose start $services
    fail "Wiederherstellung fehlgeschlagen, die Datenbank ist unverändert"
  }
# An older archive needs the migrations of the installed version.
docker compose run --rm --no-deps -T migrate < /dev/null \
  || fail "Daten eingespielt, aber die Migration ist fehlgeschlagen. Die App bleibt angehalten. Der vorige Stand liegt in $BACKUP_DIR"
# shellcheck disable=SC2086
[ -z "$services" ] || docker compose start $services
echo "Wiederhergestellt: $(docker compose exec -T db psql -U "$DB_ADMIN" -d "$DB_NAME" -tAc "$count_sql")"
if ! cmp -s "$work/sealday/.env" .env; then
  echo "Hinweis: Die .env im Archiv unterscheidet sich von der aktuellen. Sie wurde nicht ersetzt."
  echo "Nach einem Totalausfall die .env aus dem Archiv übernehmen, sonst funktionieren Kartenlinks und Push nicht."
fi
