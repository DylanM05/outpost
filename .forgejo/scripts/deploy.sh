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
[[ $(git rev-parse HEAD) == "${GITHUB_SHA:?}" ]] || fail "Wrong checkout"
if [[ ${REUSED:-false} == true ]]; then
  [[ $GITHUB_EVENT_NAME == push && $GITHUB_REF == refs/heads/main && $revision =~ ^[0-9a-f]{40}$ ]] || fail "Invalid image source"
  source_tree=$(git rev-parse --verify "$revision^{tree}") || fail "Unknown image source"
  [[ $source_tree == "$(git rev-parse 'HEAD^{tree}')" ]] || fail "Image source differs from main"
else
  [[ $revision == "$GITHUB_SHA" ]] || fail "Wrong image revision"
fi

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
# HostConfig stores the requested binding. An empty HostIp uses Docker's
# default, which can publish both IPv4 and IPv6. Reuse that exact request.
http_binding() {
  local binding
  binding=$(docker inspect -f '{{json .HostConfig.PortBindings}}' "$1") || return 1
  node -e '
    const bindings = JSON.parse(process.argv[1]);
    const ports = bindings?.["80/tcp"];
    const port = ports?.[0];
    if (ports?.length !== 1 || Object.keys(bindings).length !== 1 ||
        port?.HostPort !== "8221" || !["", "0.0.0.0", "127.0.0.1"].includes(port.HostIp)) {
      console.error("Unexpected Outpost port bindings:", JSON.stringify(bindings));
      process.exit(1);
    }
    console.log(port.HostIp ? port.HostIp + ":" + port.HostPort : port.HostPort);
  ' "$binding"
}
published_addresses() {
  docker port "$1" 80/tcp | LC_ALL=C sort
}
OUTPOST_BIND=$(http_binding "$current") || fail "Expected one HTTP mapping from port 8221 to 80. No changes made."
export OUTPOST_BIND
published=$(published_addresses "$current")
[[ -n $published ]] || fail "Outpost has no published HTTP endpoint. No changes made."
echo "Preserving Docker binding $OUTPOST_BIND and published addresses: $published"
compose=(docker-compose -p "$project" -f compose.yaml -f deploy/production.yaml)
export OUTPOST_IMAGE="$candidate"
"${compose[@]}" config --quiet
# Outpost's public remote requires no persisted checkout credentials.
tip=$(git ls-remote --exit-code origin refs/heads/main | cut -f1)
if "$check"; then
  echo "Verified the existing Compose target, published port and access to main."
  exit 0
fi
if [[ $tip != "$GITHUB_SHA" ]]; then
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
  local binding addresses
  binding=$(http_binding "$id") || return 1
  addresses=$(published_addresses "$id") || return 1
  if [[ $binding != "$OUTPOST_BIND" || $addresses != "$published" ]]; then
    echo "::error::Published HTTP binding changed during rollout" >&2
    return 1
  fi
  docker exec -i "$id" sh -e < .forgejo/scripts/smoke.sh
}
docker tag "$candidate" outpost:main
if ! rollout outpost:main; then
  echo "::error::Release failed, restoring the previous image"
  docker tag outpost:previous outpost:main
  rollout outpost:main || fail "Rollback failed. The previous image is tagged outpost:previous."
  exit 1
fi
echo "Deployed main $GITHUB_SHA using the image built from $revision."
