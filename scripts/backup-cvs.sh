#!/usr/bin/env bash
# Writes a tar archive of the private CV volume to stdout. Store it privately: it contains student CVs.
# Usage: bash scripts/backup-cvs.sh > campusbridge-cvs.tar
set -euo pipefail

cd -- "$(dirname -- "$0")/.."
docker compose exec -T api sh -c 'exec tar -C "${CV_STORAGE_PATH:-/data/cvs}" -cf - .'
