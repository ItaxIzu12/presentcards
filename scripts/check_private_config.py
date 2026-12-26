"""Fail closed if a deployment would publish management or misroute public traffic."""
import json
import sys
from urllib.parse import urlsplit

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
edge = services.get("edge")  # only with the profile "own-domain"
if edge:
    if {(str(p.get("published")), p.get("target")) for p in edge.get("ports", [])} != {("80", 80), ("443", 443)}:
        raise SystemExit("Abbruch: edge darf nur die Ports 80 und 443 verwenden.")
    if [v.get("source", "").rsplit("/", 1)[-1] for v in edge.get("volumes", [])
            if v.get("target") == "/etc/caddy/Caddyfile"] != ["Caddyfile.domain"]:
        raise SystemExit("Abbruch: edge braucht web/Caddyfile.domain.")
    domain = edge["environment"].get("CARD_DOMAIN")
    env = services["public-api"]["environment"]
    origins = [env.get("PUBLIC_CARD_ORIGIN") or "", *(env.get("PUBLIC_CARD_OLD_ORIGINS") or "").replace(",", " ").split()]
    if not domain or domain not in [urlsplit(origin).hostname for origin in origins]:
        raise SystemExit("Abbruch: CARD_DOMAIN fehlt oder steht nicht in PUBLIC_CARD_ORIGIN oder PUBLIC_CARD_OLD_ORIGINS.")
print("Geprüft: Verwaltung privat; öffentlicher Karten-Dienst getrennt und nur lokal gebunden.")
