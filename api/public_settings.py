"""Dedicated guest process: no sessions, login, or management URL routes."""
from settings import *

if not PUBLIC_CARD_ORIGIN:
    raise ImproperlyConfigured("PUBLIC_CARD_ORIGIN is required for the public card service")

ROOT_URLCONF = "cards.public_urls"
ALLOWED_HOSTS = [urlsplit(PUBLIC_CARD_ORIGIN).hostname]
CSRF_TRUSTED_ORIGINS = [PUBLIC_CARD_ORIGIN]
CSRF_COOKIE_NAME = "presentcards_public_csrf"
RATE_LIMIT_NAMESPACE = "public-cards:"
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "cards.limit.Limit",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
