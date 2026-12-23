"""Check the Tailscale addresses of the test installation.

    tailscale serve status --json | python3 scripts/check_staging_serve.py HOST MODE

before    our ports are free or already ours; nothing gets overwritten
private   9443 and 9444 are set up, nothing of the test is public
public    the same, plus the app on port 10000 through Funnel
"""
import json
import sys

host, mode = sys.argv[1:]
if mode not in ("before", "private", "public"):
    raise SystemExit("Abbruch: unbekannte Prüfung.")
config = json.load(sys.stdin) or {}
APP, CARDS = "http://127.0.0.1:8090", "http://127.0.0.1:8091"


def handlers(port):
    return ((config.get("Web") or {}).get(f"{host}:{port}") or {}).get("Handlers") or {}


for port, target in ((9443, APP), (9444, CARDS), (10000, APP)):
    found = handlers(port)
    tcp = (config.get("TCP") or {}).get(str(port)) or {}
    needed = mode == "public" or (mode == "private" and port != 10000)
    # In private mode another service may use port 10000.
    if port == 10000 and mode == "private":
        continue
    if ((found or needed) and found != {"/": {"Proxy": target}}) or (tcp and tcp != {"HTTPS": True}):
        raise SystemExit(f"Abbruch: Port {port} wird in Tailscale anders verwendet als erwartet.")
funnel = config.get("AllowFunnel") or {}
for listener, public in funnel.items():
    port = listener.rsplit(":", 1)[-1]
    ours = any(h.get("Proxy") in (APP, CARDS) for h in handlers(port).values())
    if public and (port in ("9443", "9444") or ours) and not (port == "10000" and mode != "private"):
        raise SystemExit(f"Abbruch: Die Testumgebung ist über Port {port} öffentlich. "
                         "Abschalten mit: bash scripts/staging.sh private")
if mode == "public" and not funnel.get(f"{host}:10000"):
    raise SystemExit("Abbruch: Funnel ist noch nicht freigegeben. Einen angezeigten Tailscale-Link "
                     "bestätigen und erneut starten.")
print("Geprüft: Testumgebung öffentlich auf Port 10000." if mode == "public"
      else "Geprüft: Testumgebung nur im Tailscale-Netz." if mode == "private"
      else "Geprüft: Die Ports sind frei.")
