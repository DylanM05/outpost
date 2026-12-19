#!/usr/bin/env bash
set -euo pipefail
name="outpost-preview-${GITHUB_RUN_ID:?}"
id=$(docker run -d --network none --name "$name" "$1")
trap 'docker rm -f "$id" >/dev/null' EXIT
for ((i=0; i<30; i++)); do
  if docker exec "$id" wget -qO /dev/null http://127.0.0.1/; then break; fi
  sleep 1
done
docker exec -i "$id" sh -e < .forgejo/scripts/smoke.sh
