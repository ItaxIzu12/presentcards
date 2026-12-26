"""Check the public card address from outside. Changes nothing, needs no login.

    python3 scripts/check_domain.py karten.example.org
    python3 scripts/check_domain.py server.example.ts.net:8443

Run it from another network than the server's, for example over a phone. It
tests the way from this computer only, not from other countries or networks.
"""
import http.client
import ipaddress
import socket
import ssl
import sys
import time

PRIVATE = ("/api/state", "/api/login", "/api/save", "/api/admin/users", "/api/account/export", "/app.js", "/sw.js", "/.env")


def judge_addresses(addresses):
    """Problems and hints for the addresses a name stands for."""
    problems, hints = [], []
    if not any(":" not in a for a in addresses):
        problems.append("Kein A-Eintrag: Netze ohne IPv6 erreichen die Karten nicht.")
    for a in addresses:
        # Also catches 100.64.0.0/10, used by providers without an own IPv4 and by Tailscale.
        if not ipaddress.ip_address(a).is_global:
            problems.append(f"{a} ist keine öffentliche Adresse.")
    if any(":" in a for a in addresses):
        hints.append("Es gibt einen AAAA-Eintrag. Auch IPv6 von außen prüfen.")
    return problems, hints


def request(host, port, path, method="GET"):
    c = http.client.HTTPSConnection(host, port, timeout=15, context=ssl.create_default_context())
    c.request(method, path, "{}" if method == "POST" else None, {"Content-Type": "application/json"})
    r = c.getresponse()
    return r.status, r.read(), r.headers


def check(host, port):
    try:
        addresses = sorted({info[4][0] for info in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)})
    except OSError:
        return ["Der Name lässt sich nicht auflösen. DNS-Eintrag prüfen."], []
    print("Adressen: " + ", ".join(addresses))
    problems, hints = judge_addresses(addresses)
    try:
        with socket.create_connection((host, port), 15) as raw:
            with ssl.create_default_context().wrap_socket(raw, server_hostname=host) as s:
                days = int((ssl.cert_time_to_seconds(s.getpeercert()["notAfter"]) - time.time()) // 86400)
        print(f"Zertifikat gültig, noch {days} Tage")
        if days < 14:
            problems.append(f"Das Zertifikat läuft in {days} Tagen ab und wurde nicht erneuert.")
        status, body, headers = request(host, port, "/")
        if status != 200 or b'data-public-card="true"' not in body:
            problems.append(f"Statt der Kartenseite kommt etwas anderes (Status {status}).")
        if "default-src 'self'" not in headers.get("Content-Security-Policy", ""):
            problems.append("Die Kopfzeile Content-Security-Policy fehlt.")
        if "Strict-Transport-Security" not in headers:
            hints.append("Die Kartenseite sendet kein HSTS.")
        if request(host, port, "/api/csrf")[0] != 200:
            problems.append("Die Karten-API antwortet nicht.")
        for path in PRIVATE:
            for method in ("GET", "POST"):
                if (found := request(host, port, path, method)[0]) != 404:
                    problems.append(f"{method} {path} ist nicht gesperrt (Status {found}).")
    except ssl.SSLError as e:
        problems.append(f"Kein gültiges Zertifikat ({getattr(e, 'verify_message', '') or e.reason}).")
    except (OSError, http.client.HTTPException) as e:
        problems.append(f"Port {port} ist von hier nicht erreichbar ({type(e).__name__}).")
    if port == 443:
        try:
            c = http.client.HTTPConnection(host, 80, timeout=15)
            c.request("GET", "/")
            r = c.getresponse()
            if r.status not in (301, 308) or not r.headers.get("Location", "").startswith("https://"):
                problems.append(f"Port 80 leitet nicht auf HTTPS um (Status {r.status}).")
        except (OSError, http.client.HTTPException):
            hints.append("Port 80 antwortet nicht. Adressen ohne https:// öffnen dann nicht.")
    else:
        hints.append(f"Port {port} ist in manchen Firmen-, Schul- und Hotelnetzen gesperrt.")
    return problems, hints


def main():
    if len(sys.argv) != 2 or "/" in sys.argv[1]:
        raise SystemExit("Aufruf: python3 scripts/check_domain.py karten.example.org")
    host, _, port = sys.argv[1].partition(":")
    problems, hints = check(host, int(port or 443))
    for text in problems:
        print("PROBLEM: " + text)
    for text in hints:
        print("Hinweis: " + text)
    print("Von hier aus nicht in Ordnung." if problems else "Von hier aus in Ordnung. Andere Netze und Länder sind damit nicht geprüft.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
