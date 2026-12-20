#!/usr/bin/env bash
# The trusted Forgejo runner shares its local Docker daemon across jobs.
set -euo pipefail
tree=$(git rev-parse 'HEAD^{tree}')
[[ $(git rev-parse HEAD) == "${GITHUB_SHA:?}" ]] || exit 1
candidate="outpost-ci:${GITHUB_RUN_ID:?}"

# The tag binds the verified image ID to the run and the complete Git tree.
# Only manage this repository's own tags. Keep the five newest run IDs.
tags() {
  docker image ls --format '{{.Tag}}' outpost-verified |
    awk '/^[0-9]+-[0-9a-f]+-[0-9a-f]+$/' | sort -rn
}

# Confirm the originating push really finished successfully, even if it was
# cancelled after tagging. An unavailable API is a cache miss.
passed() {
  [[ -n ${GITHUB_API_URL:-} && -n ${GITHUB_REPOSITORY:-} ]] || return 1
  curl -fsS --max-time 10 "${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/runs/$1" |
    node -e '
      let run;
      try { run = JSON.parse(require("fs").readFileSync(0, "utf8")); }
      catch { process.exit(1); }
      if (String(run.id) !== process.argv[1] || run.workflow_id !== "ci-cd.yml" ||
          run.event !== "push" || run.prettyref === "main" || run.is_fork_pull_request !== false ||
          run.commit_sha !== process.argv[2] || run.status !== "success") process.exit(1);
    ' "$1" "$2"
}

reuse() {
  local tag run saved_tree digest id revision
  [[ $GITHUB_EVENT_NAME == push && $GITHUB_REF == refs/heads/main ]] || return 1
  while read -r tag; do
    IFS=- read -r run saved_tree digest <<< "$tag"
    [[ $saved_tree == "$tree" && $digest =~ ^[0-9a-f]{64}$ ]] || continue
    id="sha256:$digest"
    [[ $(docker image inspect -f '{{.Id}}' "outpost-verified:$tag") == "$id" ]] || continue
    revision=$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$id") || continue
    [[ $revision =~ ^[0-9a-f]{40}$ ]] || continue
    [[ $(git rev-parse --verify -q "$revision^{tree}") == "$tree" ]] || continue
    passed "$run" "$revision" || continue
    # Pin this run's own reference so later retention cleanup cannot evict it.
    docker tag "$id" "$candidate" || continue
    verified_id=$id
    echo "Reusing $id from verified run $run at $revision (tree $tree)"
    return 0
  done < <(tags)
  return 1
}

case "${1:?Expected package or retain}" in
  package)
    if reuse; then
      reused=true
    else
      echo "Building and testing the full release for $GITHUB_SHA"
      docker build --pull --target test-tools -t "outpost-tests:$GITHUB_RUN_ID" .
      docker build --pull --label "org.opencontainers.image.revision=$GITHUB_SHA" -t "$candidate" .
      reused=false
    fi
    id=$(docker image inspect -f '{{.Id}}' "$candidate")
    [[ $id =~ ^sha256:[0-9a-f]{64}$ ]]
    if [[ $reused == true && $id != "$verified_id" ]]; then
      echo "::error::Selected image changed before verification"
      exit 1
    fi
    printf 'image=%s\nreused=%s\n' "$id" "$reused" >> "${GITHUB_OUTPUT:?}"
    ;;
  retain)
    [[ $GITHUB_EVENT_NAME == push && $GITHUB_REF == refs/heads/* && $GITHUB_REF != refs/heads/main ]]
    id=${2:?Expected tested image ID}
    [[ $id =~ ^sha256:[0-9a-f]{64}$ ]]
    [[ $(docker image inspect -f '{{.Id}}' "$candidate") == "$id" ]]
    [[ $(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$id") == "$GITHUB_SHA" ]]
    saved="$GITHUB_RUN_ID-$tree-${id#sha256:}"
    docker tag "$id" "outpost-verified:$saved"
    tags | grep -Fx "$saved" >/dev/null
    [[ $(docker image inspect -f '{{.Id}}' "outpost-verified:$saved") == "$id" ]]
    echo "Retained verified image $id for tree $tree"
    while read -r tag; do
      docker image rm "outpost-verified:$tag" || echo "Could not remove old verification tag $tag"
    done < <(tags | tail -n +6)
    ;;
  *) exit 2 ;;
esac
