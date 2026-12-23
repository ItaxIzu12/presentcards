"""Test installation. Mounted into the containers, never part of an image."""
from settings import *

# Cookies ignore the port, and the live app runs under the same host name.
# Names of its own keep a test sign-in from ending the live one.
SESSION_COOKIE_NAME = "sealday_staging_session"
CSRF_COOKIE_NAME = "sealday_staging_csrf"
