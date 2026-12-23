"""Fail closed if the test installation could touch the live one."""
import json
import sys

PROJECT = "sealday-staging"
PORTS = {"web": "8090", "public-web": "8091"}

config = json.load(sys.stdin)
if config.get("name") != PROJECT:
    raise SystemExit(f"Abbruch: Das Compose-Projekt heißt nicht {PROJECT}.")
for name, volume in config.get("volumes", {}).items():
    if volume.get("external") or volume.get("name") != f"{PROJECT}_{name}":
        raise SystemExit(f"Abbruch: Das Volume {name} gehört nicht zur Testumgebung.")
services = config["services"]
for name, service in services.items():
    ports = [(p.get("host_ip"), str(p.get("published")), p.get("target")) for p in service.get("ports", [])]
    if ports != ([("127.0.0.1", PORTS[name], 80)] if name in PORTS else []):
        raise SystemExit(f"Abbruch: {name} hat unerwartete Ports.")
for name in ("migrate", "api", "worker"):
    if services[name]["environment"].get("DJANGO_SETTINGS_MODULE") != "staging_settings":
        raise SystemExit(f"Abbruch: {name} verwendet nicht die Einstellungen der Testumgebung.")
if services["public-api"]["environment"].get("DJANGO_SETTINGS_MODULE") != "public_settings":
    raise SystemExit("Abbruch: Der öffentliche Dienst verwendet nicht public_settings.")
print("Geprüft: eigene Datenbank, eigene Ports, nur lokal gebunden.")
