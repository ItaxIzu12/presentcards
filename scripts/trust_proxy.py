"""Let a private Caddyfile pass on the visitor address reported by Tailscale,
and hand requests to the app only once they have arrived completely.

Reads the old file on standard input and writes the new one to standard output.
Only for a web server that listens on 127.0.0.1 behind Tailscale: anywhere else
visitors could choose their own address and escape the limits.
"""
import re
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


def whole_requests(text):
    """The app has few processes. A sender that stalls must not hold one of them."""
    if "request_buffers" in text:
        return text
    limit = "" if "max_size" in text else r"\1request_body {\n\1    max_size 16KB\n\1}\n"
    return re.sub(r"(?m)^([ \t]*)(reverse_proxy [^\n]*\{)$", limit + r"\1\2\n\1    request_buffers 32KB", text)


def convert(text):
    if "trusted_proxies" in text and NEW in text:
        return whole_requests(text)
    lines = [line for line in text.splitlines() if line.strip() and not line.strip().startswith("#")]
    if OLD not in text or "trusted_proxies" in text or not lines or lines[0].strip() == "{":
        raise SystemExit("Abbruch: Die Caddyfile weicht von der Anleitung ab. Bitte von Hand anpassen.")
    return whole_requests(OPTIONS + text.replace(OLD, NEW))


if __name__ == "__main__":
    sys.stdout.write(convert(sys.stdin.read()))
