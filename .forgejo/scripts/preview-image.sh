#!/usr/bin/env bash
set -euo pipefail
name="outpost-preview-${GITHUB_RUN_ID:?}"
id=$(docker run -d --network none --name "$name" "$1")
browser="outpost-browser-$GITHUB_RUN_ID"
cleanup() {
  docker rm -f "$browser" >/dev/null 2>&1 || true
  docker rm -f "$id" >/dev/null
}
trap cleanup EXIT
for ((i=0; i<30; i++)); do
  if docker exec "$id" wget -qO /dev/null http://127.0.0.1/; then break; fi
  sleep 1
done
# A reused image already passed this byte comparison in the original run.
if [[ ${REUSED:-false} != true ]]; then
  docker run --rm --network none "outpost-tests:$GITHUB_RUN_ID" \
    sh -ec 'cd dist && find . -type f -exec sha256sum {} +' |
    docker exec -i -w /usr/share/nginx/html "$id" sha256sum -cs -
fi
docker exec -i "$id" sh -e < .forgejo/scripts/smoke.sh

# Share only the preview's isolated loopback. No host port or live save is used.
if [[ ${REUSED:-false} != true ]]; then
  echo "Testing station navigation in headless Chromium (limit 5m)"
  timeout -k 15s 5m docker run --init --rm --name "$browser" --network "container:$id" \
    --shm-size=512m -e OUTPOST_UI_URL=http://127.0.0.1 \
    "outpost-tests:$GITHUB_RUN_ID" timeout -k 10s 5m npm run test:ui
fi
