#!/usr/bin/env bash
# Exercise retention and selection with real Git trees and simulated Docker
# and Forgejo. No host images, network calls or checkout changes.
set -euo pipefail
script="$PWD/.forgejo/scripts/verified-image.sh"
state=$(mktemp -d)
export state
trap 'rm -rf "$state"' EXIT
cd "$state"
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE
git init -q
export GIT_AUTHOR_NAME=Test GIT_COMMITTER_NAME=Test
export GIT_AUTHOR_EMAIL=test@example.org GIT_COMMITTER_EMAIL=test@example.org
empty=$(git mktree </dev/null)
base=$(git commit-tree "$empty" -m base)
echo game > index.html
git add index.html
tree=$(git write-tree)
source_sha=$(git commit-tree "$tree" -p "$base" -m feature)
merge=$(git commit-tree "$tree" -p "$base" -p "$source_sha" -m merge)
git update-ref HEAD "$source_sha"
fake_id="sha256:$(printf '%064d' 123)"
export source_sha fake_id GITHUB_SHA="$source_sha" GITHUB_RUN_ID=42 GITHUB_EVENT_NAME=push
export GITHUB_REF=refs/heads/topic GITHUB_OUTPUT="$state/output"
export GITHUB_API_URL=https://example.org/api/v1 GITHUB_REPOSITORY=owner/outpost

docker() {
  case "$1 $2" in
    "image ls") cat tags ;;
    "image inspect")
      if [[ $4 == *revision* ]]; then echo "${REVISION:-$source_sha}"
      elif [[ $5 == outpost-verified:* ]]; then echo "${TAG_ID:-$fake_id}"
      else echo "${CANDIDATE_ID:-$fake_id}"; fi ;;
    "image rm") echo "$3" >> deleted ;;
    "tag $fake_id")
      case "$3" in
        outpost-verified:*) echo "${3#*:}" >> tags ;;
        outpost-ci:43) touch reused ;;
        *) return 1 ;;
      esac ;;
    "build --pull") echo build >> builds ;;
    *) return 1 ;;
  esac
}
curl() {
  [[ $4 == "$GITHUB_API_URL/repos/$GITHUB_REPOSITORY/actions/runs/42" && ${API_DOWN:-} != yes ]] || return 1
  printf '{"id":42,"status":"%s","workflow_id":"%s","event":"push","prettyref":"topic","is_fork_pull_request":false,"commit_sha":"%s"}\n' \
    "${STATUS:-success}" "${WORKFLOW:-ci-cd.yml}" "${RUN_SHA:-$source_sha}"
}
export -f docker curl

select_image() {
  rm -f output builds reused
  bash "$script" package >log 2>&1 || { cat log; exit 1; }
  grep -qx "image=$fake_id" output
  grep -qx "reused=$1" output || { cat log; exit 1; }
  if [[ $1 == true ]]; then
    [[ -f reused && ! -e builds ]]
  else
    [[ ! -e reused && $(grep -c build builds) == 2 ]]
  fi
}

for n in 1 2 3 4 5; do echo "$n-$empty-${fake_id#sha256:}"; done > tags
bash "$script" retain "$fake_id"
[[ $(cat deleted) == "outpost-verified:1-$empty-${fake_id#sha256:}" ]]
grep -qx "42-$tree-${fake_id#sha256:}" tags
select_image false  # branch pushes always run all tests
git update-ref HEAD "$merge"
export GITHUB_SHA=$merge GITHUB_RUN_ID=43 GITHUB_REF=refs/heads/main
select_image true
GITHUB_EVENT_NAME=workflow_dispatch select_image false
if CANDIDATE_ID="sha256:$(printf '%064d' 456)" bash "$script" package >log 2>&1; then
  echo "Accepted a different image after selection" >&2
  exit 1
fi
STATUS=cancelled select_image false
STATUS=failure select_image false
WORKFLOW=other.yml select_image false
API_DOWN=yes select_image false
RUN_SHA=$base select_image false
REVISION=$base select_image false
TAG_ID=changed select_image false
git update-ref HEAD "$base"
GITHUB_SHA=$base select_image false
git update-ref HEAD "$merge"
: > tags
select_image false
echo "Verified image reuse and fallback tests passed."
