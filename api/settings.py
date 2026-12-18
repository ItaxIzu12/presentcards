import os

env = os.environ
SECRET_KEY = env["SECRET_KEY"]
ALLOWED_HOSTS = [env["DOMAIN"], "localhost"]
ROOT_URLCONF = "cards.views"
INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "cards",
]
DATABASES = {
    "default": dict(
        ENGINE="django.db.backends.postgresql",
        HOST=env.get("DB_HOST", "db"),
        NAME=env.get("DB_NAME", "cards"),
        USER="cards",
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
