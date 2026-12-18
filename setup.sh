#!/bin/sh
set -eu
cd "$(dirname "$0")"
[ "$#" = 2 ] || { echo "Aufruf: sh setup.sh cards.example.org mail@example.org"; exit 1; }
umask 077
set -C
[ ! -e .env ] || { echo ".env existiert bereits"; exit 1; }
docker build -t presentcards-init ./api
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
docker run --rm presentcards-init python init.py "$1" "$2" >| "$tmp"
test "$(wc -l < "$tmp")" -eq 7
cat "$tmp" > .env
docker compose config -q
docker compose up -d --build
docker compose exec api python -m django createsuperuser
