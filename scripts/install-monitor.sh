#!/usr/bin/env bash
# Check Sealday every five minutes (systemd timer). Reads only, changes no
# Tailscale, firewall or app settings.
#
#   sudo bash scripts/install-monitor.sh
#
# Safe to run again: existing settings stay.
set -euo pipefail
umask 077

[ "$(id -u)" = 0 ] || { echo "Bitte mit sudo ausführen."; exit 1; }
project=$(cd "$(dirname "$0")/.." && pwd)
[ -f "$project/compose.yaml" ] && [ -f "$project/.env" ] \
  || { echo "compose.yaml oder .env fehlt in $project"; exit 1; }
command -v python3 >/dev/null || { echo "python3 fehlt"; exit 1; }

etc=/etc/sealday-monitor
mkdir -p "$etc"
chmod 700 "$etc"
if [ ! -f "$etc/config" ]; then
  private=0
  [ -f "$project/compose.override.yaml" ] && private=1
  # What is public today counts as intended. Any later change is a problem.
  login=0
  if command -v tailscale >/dev/null && tailscale serve status --json | python3 -c '
import json, sys
funnel = (json.load(sys.stdin) or {}).get("AllowFunnel") or {}
sys.exit(0 if any(public and name.endswith(":443") for name, public in funnel.items()) else 1)'; then
    login=1
  fi
  cat > "$etc/config" <<EOF
# Sealday monitoring, explained in scripts/check_health.py
PROJECT_DIR=$project
CHECK_PRIVATE=$private
LOGIN_PUBLIC=$login
ALERT_COMMAND=
EOF
  echo "Als gewollt vermerkt: Verwaltung über das Internet erreichbar = $login (LOGIN_PUBLIC in $etc/config)"
fi

cat > /etc/systemd/system/sealday-monitor.service <<EOF
[Unit]
Description=Zustand von Sealday prüfen
After=docker.service

[Service]
Type=oneshot
ExecStart=/usr/bin/env python3 $project/scripts/check_health.py
StateDirectory=sealday-monitor
Nice=10
EOF

cat > /etc/systemd/system/sealday-monitor.timer <<'EOF'
[Unit]
Description=Sealday alle fünf Minuten prüfen

[Timer]
OnCalendar=*:0/5

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now sealday-monitor.timer
echo "Eingerichtet. Aktueller Zustand:"
python3 "$project/scripts/check_health.py" || true
