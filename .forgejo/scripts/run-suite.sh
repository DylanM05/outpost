#!/usr/bin/env bash
set -euo pipefail
suite=${1:?Expected a test suite}
limit=${2:?Expected a time limit}
name="outpost-tests-${GITHUB_RUN_ID:?}"
echo "Launching $suite in Docker (limit $limit)"
# Half the usual CPU weight, so the live site on this host goes first.
# Limit the Docker client as well as the tests. Clean up a stalled container
# even when the client exits before the process in the container does.
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
timeout -k 15s "$limit" docker run --init --rm --network none --name "$name" --cpu-shares 512 \
  "outpost-tests:$GITHUB_RUN_ID" timeout -k 10s "$limit" bash .forgejo/scripts/test.sh "$suite" || {
    result=$?
    if [[ $result == 124 || $result == 137 ]]; then
      echo "::error::$suite timed out or was killed (limit $limit)"
    fi
    exit "$result"
  }
