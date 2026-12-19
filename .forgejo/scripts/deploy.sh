#!/usr/bin/env bash
set -euo pipefail
fail() { echo "::error::$*" >&2; exit 1; }
check=false
if [[ ${2:-} == --check ]]; then
  check=true
else
  [[ ${GITHUB_EVENT_NAME:-} == push && ${GITHUB_REF:-} == refs/heads/main ]] || fail "Only main pushes deploy"
fi
candidate=${1:?Expected the verified image}
revision=$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$candidate")
[[ $revision == "${GITHUB_SHA:?}" && $(git rev-parse HEAD) == "$revision" ]] || fail "Wrong image or checkout"

# Serialize across runner containers, even on hosts without workflow concurrency.
if ! "$check"; then
  lock=$(docker create --name outpost-deploy-lock "$candidate" true) || fail "Another rollout owns the deployment lock"
  trap 'docker rm "$lock" >/dev/null' EXIT
fi
current=$(docker ps -q --filter label=com.docker.compose.service=outpost)
[[ $current =~ ^[a-f0-9]+$ ]] || fail "Expected exactly one running Outpost Compose service. No changes made."
project=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$current")
[[ $project =~ ^[a-z0-9][a-z0-9_-]*$ ]] || fail "Invalid project name"
previous=$(docker inspect -f '{{.Image}}' "$current")
export OUTPOST_BIND=127.0.0.1:8221
check_binding() {
  local binding
  binding=$(docker inspect -f '{{json .HostConfig.PortBindings}}' "$1") || return 1
  node -e '
    const bindings = JSON.parse(process.argv[1]);
    const ports = bindings?.["80/tcp"];
    if (ports?.length !== 1 || Object.keys(bindings).length !== 1 ||
        ports[0].HostIp + ":" + ports[0].HostPort !== process.env.OUTPOST_BIND) process.exit(1);
  ' "$binding"
}
check_binding "$current" || fail "Expected Outpost at $OUTPOST_BIND only. No changes made."
compose=(docker-compose -p "$project" -f compose.yaml -f deploy/production.yaml)
export OUTPOST_IMAGE="$candidate"
"${compose[@]}" config --quiet
# Outpost's public remote requires no persisted checkout credentials.
tip=$(git ls-remote --exit-code origin refs/heads/main | cut -f1)
if "$check"; then
  echo "Verified the existing Compose target, published port and access to main."
  exit 0
fi
if [[ $tip != "$revision" ]]; then
  echo "main has advanced. Leaving this rollout to the newer run."
  exit 0
fi
docker tag "$previous" outpost:previous
rollout() {
  export OUTPOST_IMAGE="$1"
  "${compose[@]}" up -d --no-deps --no-build --pull never --wait --wait-timeout 90 outpost || return 1
  local id
  id=$("${compose[@]}" ps -q outpost) || return 1
  [[ -n $id && $(docker inspect -f '{{.Image}}' "$id") == "$(docker image inspect -f '{{.Id}}' "$1")" ]] || return 1
  check_binding "$id" || return 1
  docker exec -i "$id" sh -e < .forgejo/scripts/smoke.sh
}
docker tag "$candidate" outpost:main
if ! rollout outpost:main; then
  echo "::error::Release failed, restoring the previous image"
  docker tag outpost:previous outpost:main
  rollout outpost:main || fail "Rollback failed. The previous image is tagged outpost:previous."
  exit 1
fi
echo "Outpost is running revision $revision."
