#!/usr/bin/env bash
set -euo pipefail
test -s public/vm/manifest.json
test -s public/vm/fs.json
go version
cc --version
"$OUTPOST_DATA_PYTHON" -c 'import tkinter, pygame, pandas, pyarrow, polars'
# Running two v86 machines concurrently causes spurious shell timeouts.
# Include a machine-readable report so accidentally skipped suites fail CI.
run_suite() {
  local report=/tmp/outpost-tests.json
  npm test -- "$@" --reporter=default --reporter=json --outputFile.json="$report"
  node -e '
    const r = require(process.argv[1]);
    if (!r.numTotalTests || r.numTotalTests !== r.numPassedTests) {
      throw Error(`Expected every test to run, got ${r.numPassedTests}/${r.numTotalTests}`);
    }
  ' "$report"
}
run_suite --maxWorkers=2 --exclude tests/relay-machine.test.ts --exclude tests/relay-content.test.ts
run_suite --no-file-parallelism tests/relay-machine.test.ts tests/relay-content.test.ts
