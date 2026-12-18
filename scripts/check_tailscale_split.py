"""Verify existing private Serve configuration before/after enabling port 8443."""
import json
import sys

host = sys.argv[1]
config = json.load(sys.stdin)
web = config.get("Web", {})
private = web.get(host + ":443", {}).get("Handlers", {})
if private.get("/", {}).get("Proxy") != "http://127.0.0.1:8080":
    raise SystemExit("Abbruch: Die private Serve-Freigabe auf Port 443 ist nicht wie erwartet eingerichtet.")
if config.get("AllowFunnel", {}).get(host + ":443", False):
    raise SystemExit("Abbruch: Port 443 ist bereits öffentlich. Zuerst Verwaltung wieder privat stellen.")
public = web.get(host + ":8443", {}).get("Handlers", {})
if public and public != {"/": {"Proxy": "http://127.0.0.1:8083"}}:
    raise SystemExit("Abbruch: Port 8443 wird bereits anders verwendet. Keine Freigabe wurde überschrieben.")
if "--enabled" in sys.argv and (not public or not config.get("AllowFunnel", {}).get(host + ":8443", False)):
    raise SystemExit("Funnel ist noch nicht freigegeben. Den angezeigten Tailscale-Link bestätigen und erneut starten.")
print("Geprüft: Port 443 bleibt privat; Port 8443 ist für den getrennten Karten-Dienst reserviert.")
