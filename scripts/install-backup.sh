#!/usr/bin/env bash
# Set up the daily encrypted Sealday backup on the server (systemd timer).
#
#   sudo bash scripts/install-backup.sh [ZWEITER_SPEICHERORT]
#
# Optional ZWEITER_SPEICHERORT: a mounted USB drive or NAS folder that gets a
# copy of every backup. Safe to run again: existing passphrase and settings stay.
set -euo pipefail
umask 077

[ "$(id -u)" = 0 ] || { echo "Bitte mit sudo ausführen."; exit 1; }
project=$(cd "$(dirname "$0")/.." && pwd)
[ -f "$project/compose.yaml" ] && [ -f "$project/.env" ] \
  || { echo "compose.yaml oder .env fehlt in $project"; exit 1; }
copy_dir=${1:-}
if [ -n "$copy_dir" ]; then
  [ -d "$copy_dir" ] && [ -w "$copy_dir" ] || { echo "Zweiter Speicherort nicht beschreibbar: $copy_dir"; exit 1; }
fi

command -v gpg >/dev/null || apt-get install -y gnupg
command -v flock >/dev/null || apt-get install -y util-linux

etc=/etc/sealday-backup
mkdir -p "$etc" /var/backups/sealday
chmod 700 "$etc" /var/backups/sealday

new_passphrase=0
if [ ! -s "$etc/passphrase" ]; then
  head -c 32 /dev/urandom | base64 | tr -d '\n=' > "$etc/passphrase"
  chmod 600 "$etc/passphrase"
  new_passphrase=1
fi

if [ ! -f "$etc/config" ] || [ -n "$copy_dir" ]; then
  cat > "$etc/config" <<EOF
# Sealday backup settings, read by scripts/backup.sh and restore-backup.sh
PROJECT_DIR=$project
BACKUP_DIR=/var/backups/sealday
COPY_DIR=$copy_dir
PASSPHRASE_FILE=$etc/passphrase
KEEP_DAILY=14
KEEP_MONTHLY=6
EOF
  chmod 600 "$etc/config"
fi

cat > /etc/systemd/system/sealday-backup.service <<EOF
[Unit]
Description=Verschlüsselte Sicherung von Sealday
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
ExecStart=/bin/bash $project/scripts/backup.sh
Nice=10
IOSchedulingClass=idle
EOF

cat > /etc/systemd/system/sealday-backup.timer <<'EOF'
[Unit]
Description=Tägliche Sicherung von Sealday um 3:30 Uhr

[Timer]
OnCalendar=*-*-* 03:30:00
RandomizedDelaySec=10min
# Runs after boot if the server was off at 3:30.
Persistent=true

[Install]
WantedBy=timers.target
EOF

cat > /etc/systemd/system/sealday-restore-test.service <<EOF
[Unit]
Description=Probe-Wiederherstellung der neuesten Sealday-Sicherung
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
ExecStart=/bin/bash $project/scripts/restore-backup.sh --test
Nice=10
EOF

cat > /etc/systemd/system/sealday-restore-test.timer <<'EOF'
[Unit]
Description=Monatliche Probe-Wiederherstellung von Sealday

[Timer]
OnCalendar=*-*-02 04:30:00
Persistent=true

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now sealday-backup.timer sealday-restore-test.timer

echo "Erste Sicherung läuft …"
systemctl start sealday-backup.service
echo "Probe-Wiederherstellung in eine Wegwerf-Datenbank …"
bash "$project/scripts/restore-backup.sh" --test

echo
echo "Eingerichtet. Nächste Sicherung: $(systemctl show sealday-backup.timer -p NextElapseUSecRealtime --value)"
if [ "$new_passphrase" = 1 ]; then
  echo
  echo "WICHTIG: Speichere jetzt die Backup-Passphrase in deinem Passwortmanager."
  echo "Ohne sie lassen sich die Sicherungen nach einem Festplattenausfall nicht öffnen."
  echo "Anzeigen mit:  sudo cat $etc/passphrase"
fi
[ -n "$copy_dir" ] || echo "Hinweis: Ohne zweiten Speicherort liegen die Sicherungen auf derselben SSD wie die Daten."
