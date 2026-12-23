"""Let a private Caddyfile pass on the visitor address reported by Tailscale.

Reads the old file on standard input and writes the new one to standard output.
Only for a web server that listens on 127.0.0.1 behind Tailscale: anywhere else
visitors could choose their own address and escape the limits.
"""
import sys

OLD = "header_up X-Real-IP {remote_host}"
NEW = "header_up X-Real-IP {client_ip}"
OPTIONS = """{
    # Only Tailscale on this computer reaches this port. It overwrites
    # X-Forwarded-For with the real address of the visitor.
    servers {
        trusted_proxies static private_ranges
        trusted_proxies_strict
    }
}

"""


def convert(text):
    if "trusted_proxies" in text and NEW in text:
        return text
    lines = [line for line in text.splitlines() if line.strip() and not line.strip().startswith("#")]
    if OLD not in text or "trusted_proxies" in text or not lines or lines[0].strip() == "{":
        raise SystemExit("Abbruch: Die Caddyfile weicht von der Anleitung ab. Bitte von Hand anpassen.")
    return OPTIONS + text.replace(OLD, NEW)


if __name__ == "__main__":
    sys.stdout.write(convert(sys.stdin.read()))
