"""Fail closed if a deployment would publish management or misroute public traffic."""
import json
import sys

services = json.load(sys.stdin)["services"]
for name in ("api", "db", "worker", "migrate", "public-api"):
    if services[name].get("ports"):
        raise SystemExit(f"Abbruch: {name} darf keinen Host-Port veröffentlichen.")
for name, port in (("web", "8080"), ("public-web", "8083")):
    ports = services[name].get("ports", [])
    if (len(ports) != 1 or ports[0].get("host_ip") != "127.0.0.1"
            or str(ports[0].get("published")) != port or ports[0].get("target") != 80):
        raise SystemExit(f"Abbruch: {name} muss ausschließlich 127.0.0.1:{port}:80 verwenden.")
if services["api"]["environment"].get("DJANGO_SETTINGS_MODULE") != "private_settings":
    raise SystemExit("Abbruch: Die bestehende private API-Konfiguration fehlt.")
if services["public-api"]["environment"].get("DJANGO_SETTINGS_MODULE") != "public_settings":
    raise SystemExit("Abbruch: Der öffentliche Dienst verwendet nicht public_settings.")
volumes = services["public-web"].get("volumes", [])
if not any(v.get("target") == "/etc/caddy/Caddyfile" and
           v.get("source", "").endswith("/web/Caddyfile.public") and v.get("read_only") for v in volumes):
    raise SystemExit("Abbruch: Der öffentliche Webserver braucht seine eingeschränkte Konfiguration.")
print("Geprüft: Verwaltung privat; öffentlicher Karten-Dienst getrennt und nur lokal gebunden.")
