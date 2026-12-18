"""Validate the explicitly requested public-login topology, without changing Serve."""
import json
import sys

host = sys.argv[1]
config = json.load(sys.stdin)
for port, target in ((443, 8080), (8443, 8083)):
    listener = host + ':' + str(port)
    expected = {'/': {'Proxy': 'http://127.0.0.1:' + str(target)}}
    if config.get('Web', {}).get(listener, {}).get('Handlers') != expected:
        raise SystemExit(f'Abbruch: Port {port} hat ein unerwartetes Ziel oder zusätzliche Pfade.')
    tcp = config.get('TCP', {}).get(str(port), {})
    if tcp and tcp != {'HTTPS': True}:
        raise SystemExit(f'Abbruch: Port {port} verwendet keine reine HTTPS-Freigabe.')
    if (port == 8443 or '--enabled' in sys.argv) and not config.get('AllowFunnel', {}).get(listener):
        raise SystemExit(f'Abbruch: Funnel für Port {port} ist noch nicht aktiviert.')
print('Geprüft: Anmeldung auf 443, getrennte Familienkarten auf 8443.')
