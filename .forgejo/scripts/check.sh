#!/usr/bin/env bash
set -euo pipefail
sed 's#https://github.com/actions/#actions/#g' .forgejo/workflows/ci-cd.yml | actionlint -shellcheck= -
for file in .forgejo/scripts/*.sh; do bash -n "$file"; done
sh -n .forgejo/scripts/smoke.sh
node --check .forgejo/scripts/relay-progress.mjs
bash .forgejo/scripts/test-deploy.sh
bash .forgejo/scripts/test-verified-image.sh

# Include committed files only. A branch's first push has a zero before SHA.
tree=$(mktemp -d)
trap 'rm -rf "$tree"' EXIT
git archive HEAD | tar -x -C "$tree"
gitleaks dir "$tree" --config .gitleaks.toml --redact --no-banner
base=${BEFORE_SHA:-}
if [[ ! $base =~ ^[0-9a-f]{40}$ ]] || ! git cat-file -e "$base^{commit}" 2>/dev/null; then
  base=$(git merge-base origin/main HEAD)
fi
git diff --check "$base" HEAD
gitleaks git . --log-opts="$base..HEAD" --config .gitleaks.toml --redact --no-banner
npm audit --audit-level=high
