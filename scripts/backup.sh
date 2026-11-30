#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "$0")/.."
docker compose exec -T db sh -c 'exec pg_dump --format=custom --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"'
