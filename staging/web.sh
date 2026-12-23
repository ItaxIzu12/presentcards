#!/bin/sh
# Start command of both web servers in the test installation.
set -eu
if ! grep -q 'staging-mark' /srv/style.css; then
 cat /staging/mark.css >> /srv/style.css
 # The name under the icon when the test app is on a home screen.
 sed -i 's/"Sealday"/"Sealday Test"/' /srv/manifest.webmanifest
 sed -i 's/<title>/<title>Test: /' /srv/index.html /srv/card.html
fi
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
