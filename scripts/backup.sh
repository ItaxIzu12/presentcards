#!/usr/bin/env bash
# Encrypted Sealday backup: database dump plus the configuration needed to
# restore it (.env, .private, compose.override.yaml). Each run checks that
# the dump is readable and the archive decrypts, then thins out old backups.
#
# Settings come from /etc/sealday-backup/config (see install-backup.sh) or
# from the environment. Runs as root from the systemd timer.
set -euo pipefail
umask 077

CONFIG=${SEALDAY_BACKUP_CONFIG:-/etc/sealday-backup/config}
# shellcheck disable=SC1090
[ -r "$CONFIG" ] && . "$CONFIG"

PROJECT_DIR=${PROJECT_DIR:?PROJECT_DIR fehlt: Ordner mit compose.yaml}
BACKUP_DIR=${BACKUP_DIR:-/var/backups/sealday}
COPY_DIR=${COPY_DIR:-}
PASSPHRASE_FILE=${PASSPHRASE_FILE:-/etc/sealday-backup/passphrase}
KEEP_DAILY=${KEEP_DAILY:-14}
KEEP_MONTHLY=${KEEP_MONTHLY:-6}
DB_ADMIN=${DB_ADMIN:-postgres}
DB_NAME=${DB_NAME:-cards}

log() { echo "sealday-backup: $*"; }
fail() { log "FEHLER: $*" >&2; exit 1; }

[ -s "$PASSPHRASE_FILE" ] || fail "Passphrase-Datei fehlt oder ist leer: $PASSPHRASE_FILE"
command -v gpg >/dev/null || fail "gpg ist nicht installiert"
cd "$PROJECT_DIR" || fail "Projektordner nicht gefunden: $PROJECT_DIR"

mkdir -p "$BACKUP_DIR"
# One backup at a time, even if a manual run overlaps the timer.
if command -v flock >/dev/null; then
  exec 9>"$BACKUP_DIR/.lock"
  flock -n 9 || fail "Es läuft bereits eine Sicherung"
fi

stamp=$(date +%Y-%m-%d-%H%M)
work=$(mktemp -d "$BACKUP_DIR/.work-XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir "$work/sealday"

log "Datenbank sichern"
docker compose exec -T db pg_dump -U "$DB_ADMIN" -Fc "$DB_NAME" > "$work/sealday/cards.dump" \
  || fail "pg_dump ist fehlgeschlagen"
# The dump must list the app's tables, not just be a non-empty file.
docker compose exec -T db pg_restore --list < "$work/sealday/cards.dump" > "$work/list" \
  || fail "Der Dump lässt sich nicht lesen"
grep -q "TABLE DATA public cards_person" "$work/list" || fail "Im Dump fehlt die Tabelle cards_person"

log "Konfiguration sichern"
for item in .env .private compose.override.yaml; do
  [ -e "$item" ] && cp -a "$item" "$work/sealday/"
done
[ -e "$work/sealday/.env" ] || fail ".env fehlt im Projektordner; ohne sie ist keine Wiederherstellung möglich"
git rev-parse HEAD > "$work/sealday/git-commit.txt" 2>/dev/null || true
date -u +%Y-%m-%dT%H:%M:%SZ > "$work/sealday/created-at.txt"

name="sealday-$stamp.tar.gpg"
tar -C "$work" -cf - sealday \
  | gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-file "$PASSPHRASE_FILE" \
        --symmetric --cipher-algo AES256 --output "$work/$name"

log "Archiv prüfen"
gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$PASSPHRASE_FILE" \
    --decrypt "$work/$name" | tar -tf - > "$work/contents" \
  || fail "Das verschlüsselte Archiv lässt sich nicht wieder öffnen"
grep -qx "sealday/cards.dump" "$work/contents" || fail "Im Archiv fehlt cards.dump"

mv "$work/$name" "$BACKUP_DIR/$name"
(cd "$BACKUP_DIR" && sha256sum "$name" > "$name.sha256")

if [ -n "$COPY_DIR" ]; then
  # A second location protects against a failing disk in the server itself.
  [ -d "$COPY_DIR" ] && [ -w "$COPY_DIR" ] || fail "Zweiter Speicherort nicht verfügbar: $COPY_DIR"
  # An unmounted USB drive leaves an empty folder on the same disk: refuse that.
  [ "$(stat -c %d "$COPY_DIR")" != "$(stat -c %d "$BACKUP_DIR")" ] \
    || fail "Zweiter Speicherort liegt auf demselben Laufwerk (nicht eingehängt?): $COPY_DIR"
  cp "$BACKUP_DIR/$name" "$BACKUP_DIR/$name.sha256" "$COPY_DIR/"
  (cd "$COPY_DIR" && sha256sum -c --quiet "$name.sha256") || fail "Kopie in $COPY_DIR ist beschädigt"
fi

thin() {
  local dir=$1 file day age
  local now
  now=$(date +%s)
  for file in "$dir"/sealday-*.tar.gpg; do
    [ -e "$file" ] || continue
    day=$(basename "$file" | cut -d- -f4)
    age=$(( (now - $(stat -c %Y "$file")) / 86400 ))
    # Daily backups for KEEP_DAILY days, the one from the 1st of a month longer.
    if { [ "$day" != "01" ] && [ "$age" -ge "$KEEP_DAILY" ]; } \
       || [ "$age" -ge $(( KEEP_MONTHLY * 31 )) ]; then
      rm -f "$file" "$file.sha256"
    fi
  done
}
thin "$BACKUP_DIR"
[ -n "$COPY_DIR" ] && thin "$COPY_DIR"

date -u +%Y-%m-%dT%H:%M:%SZ > "$BACKUP_DIR/last-success"
log "Fertig: $BACKUP_DIR/$name ($(du -h "$BACKUP_DIR/$name" | cut -f1))"
