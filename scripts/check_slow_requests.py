"""Stalled senders must not keep others out. Only for the disposable test stacks.

    python check_slow_requests.py SERVER HOST PATH [ORIGIN]
"""
import http.client
import socket
import sys
import time

server, host, path = sys.argv[1:4]
origin = sys.argv[4] if len(sys.argv) > 4 else "https://" + host
token = "a" * 32


def stalled(sent, announced):
    s = socket.create_connection((server, 80), timeout=10)
    s.sendall((f"POST {path} HTTP/1.1\r\nHost: {host}\r\nOrigin: {origin}\r\nContent-Type: application/json\r\n"
               f"Cookie: csrftoken={token}; presentcards_public_csrf={token}\r\nX-CSRFToken: {token}\r\n"
               f"Content-Length: {announced}\r\n\r\n" + "x" * sent).encode())
    return s


# Barely begun, and just below the size limit.
held = [stalled(1, 200) for _ in range(6)] + [stalled(16000, 17000) for _ in range(6)]
time.sleep(1)
start = time.monotonic()
c = http.client.HTTPConnection(server, 80, timeout=8)
try:
    c.request("GET", "/api/csrf", headers={"Host": host, "X-Forwarded-Proto": "https"})
    status = c.getresponse().status
except OSError as e:
    status = type(e).__name__
took = time.monotonic() - start
for s in held:
    s.close()
if status != 200 or took > 5:
    raise SystemExit(f"Stockende Anfragen blockieren die App: {status} nach {took:.1f} s")
print(f"Stockende Anfragen halten niemanden auf ({took:.2f} s).")
