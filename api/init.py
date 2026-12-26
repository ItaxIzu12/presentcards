import secrets, base64, sys, re
from py_vapid import Vapid
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

domain, email = sys.argv[1:]
if not re.fullmatch(r"[a-z0-9.-]+", domain) or not re.fullmatch(
    r"[\w.+-]+@[\w.-]+", email
):
    sys.exit("Domain und E-Mail prüfen")


def enc(b):
    return base64.urlsafe_b64encode(b).decode().rstrip("=")


v = Vapid()
v.generate_keys()
print(
    "DOMAIN=" + domain,
    "CONTACT=" + email,
    "SECRET_KEY=" + secrets.token_hex(48),
    "DB_PASSWORD=" + secrets.token_hex(32),
    "VAPID_PRIVATE="
    + enc(v.private_key.private_numbers().private_value.to_bytes(32, "big")),
    "VAPID_PUBLIC="
    + enc(v.public_key.public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)),
    sep="\n",
)
print("POSTGRES_PASSWORD=" + secrets.token_hex(32))
print("PUBLIC_DB_PASSWORD=" + secrets.token_hex(32))
