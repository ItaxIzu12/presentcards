import os
from urllib.parse import urlsplit
from django.core.exceptions import ImproperlyConfigured
from cards.logs import CONFIG as LOGGING

env = os.environ


def https_origin(name, value):
    value = value.rstrip("/")
    origin = urlsplit(value)
    if (origin.scheme != "https" or not origin.hostname or origin.path
            or origin.query or origin.fragment or origin.username or origin.password):
        raise ImproperlyConfigured(name + " must be an HTTPS origin without a path")
    return value


# New card links name this address.
PUBLIC_CARD_ORIGIN = env.get("PUBLIC_CARD_ORIGIN", "")
if PUBLIC_CARD_ORIGIN:
    PUBLIC_CARD_ORIGIN = https_origin("PUBLIC_CARD_ORIGIN", PUBLIC_CARD_ORIGIN)
# Addresses in links that were sent earlier. They keep working after a move.
PUBLIC_CARD_OLD_ORIGINS = [https_origin("PUBLIC_CARD_OLD_ORIGINS", value)
                           for value in env.get("PUBLIC_CARD_OLD_ORIGINS", "").replace(",", " ").split()]
SECRET_KEY = env["SECRET_KEY"]
ALLOWED_HOSTS = [env["DOMAIN"], "localhost"]
ROOT_URLCONF = "cards.views"
INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "cards",
    "db_tuning",
]
DATABASES = {
    "default": dict(
        ENGINE="django.db.backends.postgresql",
        HOST=env.get("DB_HOST", "db"),
        NAME=env.get("DB_NAME", "cards"),
        USER=env.get("DB_USER") or "cards",
        PASSWORD=env["DB_PASSWORD"],
    )
}
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "cards.limit.Limit",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
USE_TZ = True
TIME_ZONE = "UTC"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = True
SESSION_COOKIE_SAMESITE = CSRF_COOKIE_SAMESITE = "Strict"
SESSION_COOKIE_AGE = 1209600
SECURE_HSTS_SECONDS = 86400
DATA_UPLOAD_MAX_MEMORY_SIZE = 16384
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation." + name}
    for name in (
        "MinimumLengthValidator",
        "CommonPasswordValidator",
        "NumericPasswordValidator",
        "UserAttributeSimilarityValidator",
    )
]
