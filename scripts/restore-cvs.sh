#!/usr/bin/env bash
# Restores a CV archive made by scripts/backup-cvs.sh into the running api container's CV volume.
# Usage: bash scripts/restore-cvs.sh < campusbridge-cvs.tar
set -euo pipefail

cd -- "$(dirname -- "$0")/.."
docker compose exec -T api sh -c 'exec tar -C "${CV_STORAGE_PATH:-/data/cvs}" --no-same-owner -xf -'
