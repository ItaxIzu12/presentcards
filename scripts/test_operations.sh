#!/bin/sh
# Operations test with the real compose.yaml: health checks, monitoring,
# encrypted backup, test restore and full restore. Runs in a disposable copy
# with invented people and its own passphrase. No device, so no push is sent.
#   sh scripts/test_operations.sh
set -eu
cd "$(dirname "$0")/.."
name="pc-ops-$$"
# The same path inside and outside of the tools container, for Docker's mounts.
dir="$(cd "$(mktemp -d)" && pwd -P)"
mkdir "$dir/app" "$dir/backups" "$dir/etc"
tar --exclude node_modules --exclude dist --exclude '.env*' --exclude .private -cf - \
  compose.yaml db-init.sh api web scripts | tar -C "$dir/app" -xf -
chmod 755 "$dir/app/db-init.sh"
dc() { (cd "$dir/app" && docker compose "$@"); }
cleanup() {
  dc down -v --remove-orphans >/dev/null 2>&1 || true
  docker rm -f "$name-tools" >/dev/null 2>&1 || true
  docker image rm "$name-tools" >/dev/null 2>&1 || true
  # Files written by root in the tools container
  docker run --rm -v "$dir:/work" postgres:17-alpine sh -c 'rm -rf /work/* /work/.[!.]*' >/dev/null 2>&1 || true
  rm -rf "$dir"
}
trap cleanup EXIT
trap 'exit 130' INT TERM
ok() { echo "ok: $1"; }
fail() { echo "FEHLER: $1" >&2; exit 1; }

docker build -q -t presentcards-test ./api >/dev/null
docker build -q -t presentcards-web-test ./web >/dev/null
docker run --rm presentcards-test python init.py localhost test@example.com > "$dir/app/.env"
{
  echo "COMPOSE_PROJECT_NAME=$name"
  echo "COMPOSE_PROFILES=public-cards"
  echo "PUBLIC_CARD_ORIGIN=https://localhost:18444"
} >> "$dir/app/.env"
# Same images as the other tests and no ports on this computer.
cat > "$dir/app/compose.override.yaml" <<'EOF'
services:
  migrate: {image: presentcards-test}
  api: {image: presentcards-test}
  worker: {image: presentcards-test}
  public-api: {image: presentcards-test}
  web: {image: presentcards-web-test, ports: !reset []}
  public-web: {image: presentcards-web-test, ports: !reset []}
EOF
echo "test-passphrase-$name" > "$dir/etc/passphrase"
cat > "$dir/etc/config" <<EOF
PROJECT_DIR=$dir/app
BACKUP_DIR=$dir/backups
COPY_DIR=
PASSPHRASE_FILE=$dir/etc/passphrase
EOF
printf 'PROJECT_DIR=%s\nCHECK_PRIVATE=0\nALERT_COMMAND="cat >> %s/etc/alerts"\n' "$dir/app" "$dir" > "$dir/etc/monitor"

# The server's tools (GNU coreutils, gpg, flock), the same on every computer.
docker build -q -t "$name-tools" - >/dev/null <<'EOF'
FROM docker:cli
RUN apk add --no-cache bash coreutils git gnupg python3 util-linux
EOF
docker run -d --name "$name-tools" -v /var/run/docker.sock:/var/run/docker.sock -v "$dir:$dir" -w "$dir/app" \
  -e SEALDAY_BACKUP_CONFIG="$dir/etc/config" -e SEALDAY_MONITOR_CONFIG="$dir/etc/monitor" \
  "$name-tools" sleep 3600 >/dev/null
tools() { docker exec -i "$name-tools" "$@"; }
sql() { dc exec -T db psql -U postgres -d cards -tAc "$1"; }
manage() { dc run --rm --no-deps -T migrate python -m django "$@" < /dev/null; }

echo "== Start mit Health-Checks"
dc up -d --no-build --wait --wait-timeout 150 db api worker web public-api public-web >/dev/null 2>&1 \
  || { dc ps -a; dc logs --tail 20; fail "Nicht alle Dienste wurden healthy"; }
ok "alle sechs Dienste sind healthy"
sql "INSERT INTO auth_user (id,username,password,is_superuser,is_staff,is_active,first_name,last_name,email,date_joined)
       VALUES (1,'test','!',false,false,true,'','','',now());
     INSERT INTO cards_person (id,owner_id,name,day,month,zone,theme,rotation,headline,message,salt)
       SELECT n,1,'Testperson '||n,1,1,'UTC','jade','fixed','','',gen_random_uuid() FROM generate_series(1,3) n" >/dev/null

echo "== Anfragelimit lässt sich nicht mit eigenen Kopfzeilen umgehen"
codes=$(dc exec -T public-web sh -c 'for i in $(seq 32); do
  wget -S -q -O /dev/null --header "X-Real-IP: 198.51.100.$i" --header "X-Forwarded-For: 198.51.100.$i" \
    --header "Content-Type: application/json" --post-data "{}" http://127.0.0.1/api/card 2>&1 | grep -o "HTTP/1.1 [0-9]*"; done' | sort | uniq -c)
case "$codes" in *429*) ok "gefälschte IP-Angaben zählen nicht" ;; *) echo "$codes"; fail "Limit umgangen" ;; esac

echo "== Sicherung"
tools bash scripts/backup.sh > "$dir/etc/log" 2>&1 || { cat "$dir/etc/log"; fail "backup.sh"; }
archive=$(tools sh -c "ls $dir/backups/sealday-*.tar.gpg")
[ "$(tools stat -c %a "$archive")" = 600 ] || fail "Archiv ist für andere lesbar"
tools grep -aq "Testperson" "$archive" && fail "Archiv enthält Klartext"
ok "Archiv verschlüsselt und nur für den Besitzer lesbar"

echo "== Probe-Wiederherstellung"
before=$(docker volume ls -q | wc -l)
out=$(tools bash scripts/restore-backup.sh --test 2>&1) || { echo "$out"; fail "restore-backup.sh --test"; }
case "$out" in *"1 Konten, 3 Geburtstage"*) ok "Probe zeigt 1 Konto und 3 Geburtstage" ;; *) echo "$out"; fail "falsche Zahlen" ;; esac
[ "$(docker volume ls -q | wc -l)" = "$before" ] || fail "Die Probe hinterlässt ein Volume mit entschlüsselten Daten"
ok "keine entschlüsselten Daten zurückgelassen"
tools sh -c "cp $archive $dir/etc/bad.tar.gpg && printf x | dd of=$dir/etc/bad.tar.gpg bs=1 seek=900 conv=notrunc 2>/dev/null"
tools bash scripts/restore-backup.sh --test "$dir/etc/bad.tar.gpg" >/dev/null 2>&1 && fail "beschädigtes Archiv angenommen"
ok "beschädigtes Archiv abgelehnt"
echo "falsch" > "$dir/etc/wrong"
sed "s|etc/passphrase|etc/wrong|" "$dir/etc/config" > "$dir/etc/config-wrong"
tools env SEALDAY_BACKUP_CONFIG="$dir/etc/config-wrong" bash scripts/restore-backup.sh --test "$archive" >/dev/null 2>&1 \
  && fail "falsche Passphrase angenommen"
ok "falsche Passphrase abgelehnt"

echo "== Überwachung"
monitor() { tools env STATE_DIRECTORY="$dir/etc" python3 scripts/check_health.py; }
out=$(monitor) || true
# The disk of the computer running this test is not the subject.
[ -z "$(echo "$out" | grep PROBLEM | grep -v Festplatte)" ] || { echo "$out"; fail "Fehlalarm"; }
ok "kein Fehlalarm im Normalbetrieb"
dc stop worker >/dev/null 2>&1
sql "UPDATE cards_workerstate SET beat = now() - interval '10 minutes';
     UPDATE cards_person SET day = extract(day from now() at time zone 'utc'), month = extract(month from now() at time zone 'utc') WHERE id = 1;
     INSERT INTO cards_device (id,owner_id,endpoint,keys,zone,hour,mode) VALUES (1,1,'https://push.invalid/x','{}','UTC',0,'local');
     INSERT INTO cards_notice (device_id,person_id,year,kind,status,due_at,retry_at,attempts)
       SELECT 1,1,extract(year from now() at time zone 'utc'),'local','retry',now() - interval '1 hour',now() - interval '1 hour',1" >/dev/null
out=$(monitor) && fail "Worker-Ausfall nicht gemeldet"
for text in "Dienst worker läuft nicht" "Der Push-Worker hat sich seit 10 Minuten nicht" "Überfällige Erinnerungen: 1"; do
  case "$out" in *"$text"*) ok "gemeldet: $text" ;; *) echo "$out"; fail "nicht gemeldet: $text" ;; esac
done
case "$out" in *Testperson*) fail "Meldung enthält einen Namen" ;; esac
[ ! -e "$dir/etc/alerts" ] || fail "Alarm schon nach der ersten Prüfung"
monitor >/dev/null || true
grep -q "Push-Worker" "$dir/etc/alerts" || fail "ALERT_COMMAND wurde nicht aufgerufen"
ok "Alarm nach der zweiten Prüfung in Folge"
dc run --rm --no-deps -T worker python healthcheck.py worker < /dev/null >/dev/null 2>&1 && fail "Health-Check erkennt den alten Heartbeat nicht"
ok "Health-Check des Workers schlägt bei altem Heartbeat fehl"
sql "DELETE FROM cards_notice; DELETE FROM cards_device" >/dev/null

echo "== Echte Wiederherstellung einer Sicherung von vor einem Update"
# An archive of the previous schema, as it exists right before an update.
manage migrate cards 0007 --noinput >/dev/null 2>&1 || fail "Rückwärtsmigration im Testaufbau"
sleep 1
tools sh -c "rm $dir/backups/sealday-*" && tools bash scripts/backup.sh >/dev/null
old=$(tools sh -c "ls $dir/backups/sealday-*.tar.gpg")
tools mv "$old" "$dir/etc/old.tar.gpg"
manage migrate --noinput >/dev/null 2>&1
sql "DELETE FROM cards_cardevent; DELETE FROM cards_person" >/dev/null
echo nein | tools bash scripts/restore-backup.sh --live "$dir/etc/old.tar.gpg" >/dev/null 2>&1 && fail "ohne Bestätigung ausgeführt"
[ "$(sql 'SELECT count(*) FROM cards_person')" = 0 ] || fail "trotz Abbruch verändert"
out=$(echo WIEDERHERSTELLEN | tools bash scripts/restore-backup.sh --live "$dir/etc/old.tar.gpg" 2>&1) || { echo "$out"; fail "--live"; }
[ "$(sql 'SELECT count(*) FROM cards_person')" = 3 ] || { echo "$out"; fail "Personen fehlen nach der Wiederherstellung"; }
manage migrate --check >/dev/null 2>&1 || fail "Die Datenbank passt nicht zur installierten Version"
[ "$(sql "SELECT tableowner FROM pg_tables WHERE tablename = 'cards_person'")" = cards ] || fail "falscher Besitzer"
tools sh -c "ls $dir/backups/sealday-*.tar.gpg" >/dev/null || fail "Der Stand davor wurde nicht gesichert"
dc up -d --no-build --wait --wait-timeout 150 api worker web public-api public-web >/dev/null 2>&1 || fail "Dienste nach der Wiederherstellung nicht healthy"
ok "Daten zurück, Schema aktuell, Dienste healthy, voriger Stand gesichert"
echo "Betriebstest bestanden."
