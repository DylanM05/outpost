#!/usr/bin/env bash
# Exercise the real rollout script against a fake daemon, never the live site.
set -euo pipefail
export GITHUB_EVENT_NAME=push GITHUB_REF=refs/heads/main GITHUB_SHA=abc123
state=$(mktemp -d)
export state
trap 'rm -rf "$state"' EXIT

git() {
  case "$1" in
    rev-parse)
      case "$2" in
        HEAD) echo "$GITHUB_SHA" ;;
        'HEAD^{tree}') echo tree ;;
        --verify) echo "${SOURCE_TREE:-tree}" ;;
        *) return 1 ;;
      esac ;;
    ls-remote) echo "${TIP:-$GITHUB_SHA}" ;;
    *) return 1 ;;
  esac
}
docker() {
  case "$1 $2" in
    "image inspect")
      if [[ $4 == *revision* ]]; then echo "${REVISION:-$GITHUB_SHA}"; else cat "$state/tag"; fi ;;
    "create --name") echo lock ;;
    "rm lock") touch "$state/released" ;;
    "ps -q") echo "${SERVICES-abcdef}" ;;
    "port abcdef")
      [[ $3 == 80/tcp ]] || return 1
      if [[ ${FAIL_ADDRESS:-} == yes && $(cat "$state/live") == new ]]; then
        echo 0.0.0.0:8221
      elif [[ -z ${IP-127.0.0.1} ]]; then
        printf '%s\n' '0.0.0.0:8221' '[::]:8221'
      else
        echo "${IP-127.0.0.1}:8221"
      fi ;;
    "inspect -f")
      case "$3" in
        *project*) echo game ;;
        *PortBindings*)
          if [[ -n ${BINDINGS:-} ]]; then echo "$BINDINGS"; return; fi
          printf '{"80/tcp":[{"HostIp":"%s","HostPort":"%s"}]}\n' "${IP-127.0.0.1}" "${PORT:-8221}" ;;
        *Image*) cat "$state/live" ;;
        *) return 1 ;;
      esac ;;
    "tag old") [[ $3 == outpost:previous ]] ;;
    "tag candidate") echo new > "$state/tag" ;;
    "tag outpost:previous") echo old > "$state/tag" ;;
    "exec -i") [[ ${FAIL_SMOKE:-} != yes || $(cat "$state/live") == old ]] ;;
    *) return 1 ;;
  esac
}
docker-compose() {
  [[ $1 == -p && $2 == game && $OUTPOST_BIND == "${EXPECTED_BIND:-127.0.0.1:8221}" ]] || return 1
  case " $* " in
    *" config "*) return 0 ;;
    *" up "*)
      cat "$state/tag" >> "$state/attempts"
      cp "$state/tag" "$state/live"
      [[ ${FAIL_HEALTH:-} != yes || $(cat "$state/live") == old ]] ;;
    *" ps "*) echo abcdef ;;
    *) return 1 ;;
  esac
}
export -f docker docker-compose git
try_deploy() {
  local expected=$1 result=0
  echo old > "$state/live"
  rm -f "$state/released" "$state/attempts"
  bash .forgejo/scripts/deploy.sh candidate >"$state/log" 2>&1 || result=$?
  if [[ $result != "$expected" ]]; then cat "$state/log"; exit 1; fi
  if [[ $expected == 1 && -z ${FAIL_SMOKE:-} && -z ${FAIL_HEALTH:-} && -z ${FAIL_ADDRESS:-} ]]; then
    [[ ! -e $state/attempts && $(cat "$state/live") == old ]]
  fi
}
echo old > "$state/live"
GITHUB_REF=refs/heads/topic bash .forgejo/scripts/deploy.sh candidate --check
[[ ! -e $state/attempts && ! -e $state/released && $(cat "$state/live") == old ]]
GITHUB_REF=refs/heads/topic try_deploy 1
GITHUB_EVENT_NAME=workflow_dispatch try_deploy 1
REVISION=wrong try_deploy 1
source_sha=$(printf '%040d' 12)
REVISION=$source_sha try_deploy 1
REUSED=true REVISION=$source_sha SOURCE_TREE=different try_deploy 1
REUSED=true REVISION=$source_sha try_deploy 0
[[ $(cat "$state/live") == new && -e $state/released ]]
REUSED=true REVISION=$source_sha TIP=newer try_deploy 0
[[ ! -e $state/attempts && -e $state/released ]]
SERVICES='' try_deploy 1
SERVICES=$'aaaa\nbbbb' try_deploy 1
IP='' EXPECTED_BIND=8221 try_deploy 0
[[ $(cat "$state/live") == new ]]
IP=0.0.0.0 EXPECTED_BIND=0.0.0.0:8221 try_deploy 0
[[ $(cat "$state/live") == new ]]
IP=192.0.2.10 try_deploy 1
BINDINGS='{}' try_deploy 1
BINDINGS='{"80/tcp":[{"HostIp":"","HostPort":"8221"}],"443/tcp":[{"HostIp":"","HostPort":"443"}]}' try_deploy 1
BINDINGS='{"80/tcp":[{"HostIp":"","HostPort":"8221"},{"HostIp":"","HostPort":"8080"}]}' try_deploy 1
PORT=8080 try_deploy 1
TIP=newer try_deploy 0
[[ ! -e $state/attempts && -e $state/released ]]
try_deploy 0
[[ $(cat "$state/live") == new && -e $state/released ]]
for failure in FAIL_SMOKE FAIL_HEALTH FAIL_ADDRESS; do
  export "$failure=yes"
  try_deploy 1
  [[ $(cat "$state/attempts") == $'new\nold' && $(cat "$state/live") == old && -e $state/released ]]
  unset "$failure"
done
echo "Deployment guard and rollback tests passed."
