#!/bin/sh
# Look for known vulnerabilities in the packages and in the images of Sealday.
#   sh scripts/scan_images.sh
#
# For the development computer, not the server: it pulls the current base images.
# The app is built under names of its own. The scanner gets exported files, no access to
# Docker, and sends nothing about them. It downloads its list of known
# vulnerabilities. Findings need a judgement, so this is not part of the CI.
set -eu
cd "$(dirname "$0")/.."
# Fixed by digest: a scanner is itself a program from outside.
trivy=aquasec/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36
dir="$(cd "$(mktemp -d)" && pwd -P)"
trap 'rm -rf "$dir"; docker image rm sealday-scan-api sealday-scan-web >/dev/null 2>&1 || true' EXIT
trap 'exit 130' INT TERM
mkdir "$dir/images"

echo "== npm und Python"
(cd web && npm audit) || true
(cd browser-tests && npm audit) || true
docker run --rm -v "$PWD/api/requirements.txt:/requirements.txt:ro" python:3.12-slim sh -c \
  'pip install -q --root-user-action=ignore pip-audit 2>/dev/null && pip-audit --no-deps -r /requirements.txt 2>&1 | grep -v ^WARNING' || true

echo "== Images"
docker build -q --pull -t sealday-scan-api ./api >/dev/null
docker build -q --pull -t sealday-scan-web ./web >/dev/null
docker pull -q postgres:17-alpine >/dev/null
docker save sealday-scan-api -o "$dir/images/api.tar"
docker save sealday-scan-web -o "$dir/images/web.tar"
docker save postgres:17-alpine -o "$dir/images/db.tar"
scan() { docker run --rm -v sealday-scan-cache:/root/.cache -v "$dir/images:/images:ro" "$trivy" "$@"; }
scan image --download-db-only --quiet
for name in api web db; do
  echo "-- $name"
  scan image --input "/images/$name.tar" --skip-db-update --skip-java-db-update --scanners vuln \
    --severity HIGH,CRITICAL --ignore-unfixed --disable-telemetry --skip-version-check --quiet
done
echo "Gezeigt sind hohe und kritische Funde, für die es eine Korrektur gibt."
