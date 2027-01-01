#!/bin/sh
# Operations test with the real compose.yaml: health checks, limits per
# visitor, monitoring, encrypted backup, test restore and full restore. Runs in a disposable copy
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
  echo "COMPOSE_PROFILES=public-cards,own-domain"
  echo "PUBLIC_CARD_ORIGIN=https://localhost:18444"
  echo "CARD_DOMAIN=localhost"
} >> "$dir/app/.env"
# The private web server as an existing installation has it.
mkdir "$dir/app/.private"
cat > "$dir/app/.private/Caddyfile" <<'EOF'
http://localhost {
    handle /api/* {
        reverse_proxy api:8000 {
            header_up X-Real-IP {remote_host}
            header_up X-Forwarded-Proto https
        }
    }
}
EOF
# Same images as the other tests and no ports on this computer.
cat > "$dir/app/compose.override.yaml" <<'EOF'
services:
  migrate: {image: presentcards-test}
  api: {image: presentcards-test}
  worker: {image: presentcards-test}
  public-api: {image: presentcards-test}
  web:
    image: presentcards-web-test
    ports: !reset []
    volumes: ["./.private/Caddyfile:/etc/caddy/Caddyfile:ro"]
  public-web: {image: presentcards-web-test, ports: !reset []}
  edge: {image: presentcards-web-test, ports: !reset []}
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
dc up -d --no-build --wait --wait-timeout 150 db api worker web public-api public-web edge >/dev/null 2>&1 \
  || { dc ps -a; dc logs --tail 20; fail "Nicht alle Dienste wurden healthy"; }
ok "alle sieben Dienste sind healthy"
# Birthdays half a year away: on a fixed day, all three would be due once a year.
sql "INSERT INTO auth_user (id,username,password,is_superuser,is_staff,is_active,first_name,last_name,email,date_joined)
       VALUES (1,'test','!',false,false,true,'','','',now());
     INSERT INTO cards_person (id,owner_id,name,day,month,zone,theme,rotation,headline,message,salt)
       SELECT n,1,'Testperson '||n,1,extract(month from now() + interval '6 months'),'UTC','jade','fixed','','',gen_random_uuid() FROM generate_series(1,3) n" >/dev/null

echo "== Limits je Besucher hinter Tailscale"
# A visitor as Tailscale passes it on: one X-Forwarded-For value, overwritten there.
cat > "$dir/etc/visit.py" <<'EOF'
import http.client, json, sys
server, path, forwarded, claimed, count = sys.argv[1:]
codes = []
for n in range(int(count)):
    c = http.client.HTTPConnection(server, 80, timeout=10)
    c.request("POST", path, json.dumps({}), {
        "Host": "localhost", "Content-Type": "application/json", "X-Forwarded-Proto": "https",
        "X-Forwarded-For": forwarded.replace("N", str(n)), "X-Real-IP": claimed.replace("N", str(n))})
    codes.append(c.getresponse().status)
print(codes.count(429))
EOF
visit() { dc exec -T api python - "$@" < "$dir/etc/visit.py"; }
# The counters start anew every minute: do not begin right before it ends.
fresh_minute() { [ "$(date +%S | sed 's/^0//')" -lt 40 ] || sleep "$((61 - $(date +%S | sed 's/^0//')))"; }
fresh_minute
[ "$(visit public-web /api/card 203.0.113.1 198.51.100.N 32)" -ge 2 ] || fail "selbst gesetztes X-Real-IP umgeht das Limit"
ok "selbst gesetztes X-Real-IP zählt nicht"
[ "$(visit public-web /api/card 203.0.113.2 x 5)" = 0 ] || fail "Besucher teilen sich das Limit"
ok "ein anderer Besucher ist davon nicht betroffen"
[ "$(visit public-web /api/card "198.51.100.N, 203.0.113.3" x 32)" -ge 2 ] || fail "vorangestellte Adressen umgehen das Limit"
ok "nur die zuletzt angehängte Adresse zählt"

echo "== Karten unter eigener Domain"
# Caddy makes its own certificate for "localhost". A real one needs a domain.
cat > "$dir/etc/edge.py" <<'EOF'
import http.client, socket, ssl, sys
def ask(method, path, host="localhost", **headers):
    context = ssl._create_unverified_context()
    c = http.client.HTTPSConnection("edge", 443, timeout=10, context=context)
    c.sock = context.wrap_socket(socket.create_connection(("edge", 443), 10), server_hostname="localhost")
    c.request(method, path, "{}" if method == "POST" else None, {"Host": host, "Content-Type": "application/json", **headers})
    r = c.getresponse()
    return r.status, r.read(), r.headers
status, body, headers = ask("GET", "/")
assert status == 200 and b'data-public-card="true"' in body, status
assert headers.get_all("Strict-Transport-Security") == ["max-age=86400"], headers
assert ask("GET", "/api/csrf")[2].get_all("Strict-Transport-Security") == ["max-age=86400"]
for path in ("/api/state", "/api/login", "/api/admin/users", "/api/account/export", "/api/push-receipt", "/app.js", "/sw.js"):
    for method in ("GET", "POST"):
        assert ask(method, path)[0] == 404, (method, path)
c = http.client.HTTPConnection("edge", 80, timeout=10)
c.request("GET", "/", headers={"Host": "localhost"})
r = c.getresponse()
assert r.status == 308 and r.headers["Location"].startswith("https://localhost"), r.status
# Whatever a visitor claims about the own address, all requests count together.
codes = [ask("POST", "/api/card", **{"X-Forwarded-For": f"198.51.100.{n}", "X-Real-IP": f"198.51.100.{n}"})[0] for n in range(32)]
assert codes.count(429) >= 2, codes
EOF
fresh_minute
dc exec -T api python - < "$dir/etc/edge.py" || fail "Karten unter eigener Domain"
ok "nur Karten, HTTPS erzwungen, Limits je Besucher"

echo "== Eigene Datenbankrolle"
role() { dc exec -T public-api python -c 'import django; django.setup()
from django.db import connection
c = connection.cursor(); c.execute("SELECT current_user"); print(c.fetchone()[0])'; }
[ "$(role)" = cards_public ] || fail "neue Installation ohne eigene Rolle"
# As an installation from before: no password in .env and no such role.
sed -i.bak '/^PUBLIC_DB_PASSWORD=/d' "$dir/app/.env" && rm "$dir/app/.env.bak"
sql "DROP OWNED BY cards_public; DROP ROLE cards_public" >/dev/null
dc up -d --no-deps --no-build --wait public-api >/dev/null 2>&1 || fail "läuft ohne eigene Rolle nicht"
[ "$(role)" = cards ] || fail "Ausgangslage falsch"
ok "ohne neue Einstellung läuft alles wie bisher"
out=$(tools bash scripts/enable-public-db-role.sh 2>&1) || { echo "$out"; fail "enable-public-db-role.sh"; }
[ "$(role)" = cards_public ] || { echo "$out"; fail "Rolle nicht umgestellt"; }
case "$out" in *"$(sed -n 's/^PUBLIC_DB_PASSWORD=//p' "$dir/app/.env")"*) fail "Passwort ausgegeben" ;; esac
tools bash scripts/enable-public-db-role.sh | grep -q "schon eingerichtet" || fail "zweiter Aufruf"
# A role that cannot sign in must not take the cards offline.
sql "ALTER ROLE cards_public CONNECTION LIMIT 0" >/dev/null
sed -i.bak '/^PUBLIC_DB_PASSWORD=/d' "$dir/app/.env" && rm "$dir/app/.env.bak"
tools bash scripts/enable-public-db-role.sh >/dev/null 2>&1 && fail "Fehler nicht bemerkt"
grep -q PUBLIC_DB_PASSWORD "$dir/app/.env" && fail "Einstellung nach Abbruch nicht zurückgesetzt"
[ "$(role)" = cards ] || fail "Kartendienst nach Abbruch gestört"
sql "ALTER ROLE cards_public CONNECTION LIMIT -1" >/dev/null
tools bash scripts/enable-public-db-role.sh >/dev/null 2>&1 || fail "dritter Aufruf"
ok "Umstellung geprüft, bei einem Fehler gilt wieder die gemeinsame Rolle"

echo "== Umstellung der privaten Caddyfile"
fresh_minute
visit web /api/login 203.0.113.4 x 6 >/dev/null
[ "$(visit web /api/login 203.0.113.5 x 1)" = 1 ] || fail "Ausgangslage falsch: Limit war schon getrennt"
ok "vorher: gemeinsames Limit nachgestellt"
# Stand-ins for the server: Tailscale, its HTTPS and the port check (tested on its own).
cat > "$dir/etc/tailscale" <<'EOF'
#!/bin/sh
[ "$1" = ip ] && echo 100.64.0.9 || echo '{"Self":{"DNSName":"localhost."}}'
EOF
cat > "$dir/etc/curl" <<'EOF'
#!/bin/sh
for arg; do case "$arg" in https://*:8443/*) server=public-web ;; https://*) server=web ;; esac; done
exec docker compose exec -T api python -c 'import http.client, os, sys
c = http.client.HTTPConnection(sys.argv[1], 80, timeout=10)
c.request("GET", "/api/csrf", headers={"Host": "localhost", "X-Forwarded-For": sys.argv[2]})
sys.exit(c.getresponse().status != 200)' "$server" "${FAKE_ADDRESS:-100.64.0.9}"
EOF
chmod 755 "$dir/etc/tailscale" "$dir/etc/curl"
echo 'import sys; sys.stdin.read()' > "$dir/app/scripts/check_private_config.py"
switch() { tools env PATH="$dir/etc:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" "$@" bash scripts/enable-visitor-limits.sh 2>&1; }
cp "$dir/app/.private/Caddyfile" "$dir/etc/Caddyfile.old"
out=$(switch FAKE_ADDRESS=192.0.2.1) && { echo "$out"; fail "fehlende Besucheradresse nicht bemerkt"; }
case "$out" in *"kommt nicht an"*) ;; *) echo "$out"; fail "aus einem anderen Grund abgebrochen" ;; esac
tools cmp -s .private/Caddyfile "$dir/etc/Caddyfile.old" || fail "Konfiguration nach Abbruch nicht zurückgesetzt"
ok "kommt die Adresse nicht an, gilt wieder die alte Konfiguration"
out=$(switch) || { echo "$out"; fail "enable-visitor-limits.sh"; }
switch >/dev/null || fail "zweiter Aufruf"
fresh_minute
[ "$(visit web /api/login 203.0.113.4 x 6)" = 1 ] || fail "Limit greift nach der Umstellung nicht"
[ "$(visit web /api/login 203.0.113.5 x 1)" = 0 ] || fail "Besucher teilen sich weiter das Limit"
ok "nachher: ein Fremder sperrt niemanden mehr aus"
dc exec -T api python - web localhost /api/push-receipt < scripts/check_slow_requests.py || fail "langsame Anfragen blockieren die App"
ok "langsame Anfragen halten die App nicht auf"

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
dc up -d --no-build --wait --wait-timeout 150 api worker web public-api public-web edge >/dev/null 2>&1 || fail "Dienste nach der Wiederherstellung nicht healthy"
[ "$(role)" = cards_public ] || fail "Kartendienst ohne eigene Rolle"
[ "$(sql "SELECT has_table_privilege('cards_public', 'cards_person', 'SELECT') AND NOT has_any_column_privilege('cards_public', 'cards_device', 'SELECT')")" = t ] \
  || fail "Rechte nach der Wiederherstellung falsch"
ok "Daten zurück, Rechte gesetzt, Schema aktuell, Dienste healthy, voriger Stand gesichert"
echo "Betriebstest bestanden."
