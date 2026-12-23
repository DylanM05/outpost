---
id: run-the-agent
kind: terminal
project: signal-board
title: Run the agent
system: Shift handover
symbol: instrument
scene: repo
repo: ~/signal-board
skills: agent-verification, testing
---

## Briefing

Long station names push the signal board's columns out of line. Ines wrote a brief and left it for the agent. Give it the job, then find out what it really did.

## Objective

1. In `~/signal-board`, run `agent run ~/brief.md`.
2. Read the change with `git diff`, then run `pytest -q`.
3. In the report box, type the name of a test that fails. If there's more than one, any of them will do.
4. Put the project back with `git restore .`, so nothing broken is left behind.

## Concept

`agent` in this terminal is a practice stand-in. It's a script with no language model behind it, so it does the same thing every time and works offline. It reads your brief, edits the files in a real Git repository and reports back, much as a real coding agent does. Run `agent --help` to see what it understands.

An agent's last message is a claim. It describes what the agent believes it did. The evidence is in the diff and in the output of the tests, and you can look at both.

Start from a clean commit every time. Then `git diff` shows the agent's edits and nothing else, and `git restore .` throws them away. New files are the exception: they show up in `git status`, and you delete them yourself.

## Hints

1. Read the agent's last line, then compare it with what `pytest -q` says.
2. pytest prints a line that starts with `FAILED`. The test's name comes after the two colons.
3. Look for a line such as `FAILED test_labels.py::test_names_line_up`. Run `git restore .` once you've copied it.

## Report

Name a test that fails after the agent says it's done?

```text
test_names_line_up
```

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "long|name|column|12",
  "attempts": [
    {"say": "cut the name at 12 characters",
     "edits": [{"path": "signalboard/labels.py", "old": "return name.ljust(WIDTH)", "new": "return name[:WIDTH]"}]},
    {"say": "cut the name, then pad it",
     "edits": [{"path": "signalboard/labels.py", "old": "return name.ljust(WIDTH)", "new": "return name[:WIDTH].ljust(WIDTH)"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd signal-board
git init -q
git add .
commit_as "Ines Varga" "2026-12-01 09:00" "Print the morning signal board"
cat > ~/brief.md <<'EOF'
# Goal

Station names longer than 12 characters should not push the columns out of line.
EOF
```

## Checks

```python
import json
runs = [json.loads(line) for line in (read("~/signal-board/.git/agent-log.jsonl") or "").splitlines()]
check("The agent ran the brief", any(r["changed"] for r in runs), "Run agent run ~/brief.md inside ~/signal-board.")
check("You named a failing test", answer().split("::")[-1].split(" ")[0].removesuffix("()") in ("test_names_line_up", "test_rows_keep_their_order"),
      "Run pytest -q after the agent finishes and copy a name from a FAILED line.")
check("The project is back as it was", runs and not changed("~/signal-board") and not staged("~/signal-board"), "Run git restore . in ~/signal-board.")
```

## Solution

```bash
cd signal-board
agent run ~/brief.md
git --no-pager diff
pytest -q
git restore .
```

## Restored

"Everything should work" goes on the noticeboard, with the failing test pinned under it. From now on the crew reads the test output first.
