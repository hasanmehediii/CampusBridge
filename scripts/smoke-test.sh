#!/usr/bin/env bash
set -euo pipefail

base_url=${CAMPUSBRIDGE_BASE_URL:-http://localhost:8080}
health=$(curl --fail --silent --show-error --retry 5 --retry-connrefused --retry-delay 1 "$base_url/actuator/health")
page=$(curl --fail --silent --show-error "$base_url/")

grep -Eq '"status"[[:space:]]*:[[:space:]]*"UP"' <<< "$health"
grep -Fq '<title>CampusBridge</title>' <<< "$page"
printf '%s\n' 'CampusBridge shell and backend health are reachable.'
