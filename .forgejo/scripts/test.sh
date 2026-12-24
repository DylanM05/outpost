#!/usr/bin/env bash
set -euo pipefail
suite=${1:?Expected core, machine, missions or answers}
echo "Starting $suite tests with $(node --version)"
test -s public/vm/manifest.json
test -s public/vm/fs.json

case "$suite" in
  core)
    go version
    cc --version
    echo "Starting the desktop test display"
    export DISPLAY=:99
    Xvfb "$DISPLAY" -screen 0 1280x1024x24 -nolisten tcp -noreset &
    display_pid=$!
    trap 'kill "$display_pid" 2>/dev/null || true' EXIT
    # Exercise a real window before starting Vitest. Avoid waiting indefinitely
    # for xvfb-run's ready signal when it is the container's first process.
    timeout -k 5s 30s "$OUTPOST_TK_PYTHON" - <<'PY'
import time
import tkinter as tk

for attempt in range(100):
    try:
        root = tk.Tk()
        root.destroy()
        break
    except tk.TclError:
        if attempt == 99:
            raise
        time.sleep(0.1)
print("Desktop display ready")
PY
    "$OUTPOST_DATA_PYTHON" -c 'import pygame, pandas, pyarrow, polars'
    # Tests that boot the relay machine are slow and have their own suites.
    # Name them relay-*.test.ts to keep them out of this one.
    args=(--maxWorkers=2 --exclude 'tests/relay-*.test.ts')
    ;;
  machine|missions|answers)
    case "$suite" in
      machine) file=tests/relay-machine.test.ts ;;
      missions) file=tests/relay-content.test.ts ;;
      answers) file=tests/relay-answers.test.ts ;;
    esac
    # A failed emulator can cause every later test to time out in turn.
    args=(--bail=1 --no-file-parallelism "$file" --reporter=./.forgejo/scripts/relay-progress.mjs)
    ;;
  *) echo "Unknown suite: $suite" >&2; exit 2 ;;
esac

report="/tmp/outpost-$suite.json"
npm test -- "${args[@]}" --reporter=default --reporter=json --outputFile.json="$report"
node -e '
  const r = require(process.argv[1]);
  if (!r.numTotalTests || r.numTotalTests !== r.numPassedTests) {
    throw Error(`Expected every test to run, got ${r.numPassedTests}/${r.numTotalTests}`);
  }
' "$report"
