#!/usr/bin/env bash
# Restores a dump made by scripts/backup.sh into the running Compose database, replacing existing objects.
# Usage: bash scripts/restore.sh < campusbridge.dump   (stop traffic first; restart the api afterwards)
set -euo pipefail

cd -- "$(dirname -- "$0")/.."
docker compose exec -T db sh -c 'exec pg_restore --clean --if-exists --no-owner --single-transaction --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"'
