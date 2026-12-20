#!/usr/bin/env bash
set -euo pipefail
name="outpost-preview-${GITHUB_RUN_ID:?}"
id=$(docker run -d --network none --name "$name" "$1")
trap 'docker rm -f "$id" >/dev/null' EXIT
for ((i=0; i<30; i++)); do
  if docker exec "$id" wget -qO /dev/null http://127.0.0.1/; then break; fi
  sleep 1
done
# Verify that the files being served are exactly the build in the test image.
docker run --rm --network none "outpost-tests:$GITHUB_RUN_ID" \
  sh -ec 'cd dist && find . -type f -exec sha256sum {} +' |
  docker exec -i -w /usr/share/nginx/html "$id" sha256sum -cs -
docker exec -i "$id" sh -e < .forgejo/scripts/smoke.sh
