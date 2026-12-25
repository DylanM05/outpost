---
id: give-it-a-check
kind: terminal
project: signal-board
title: Give it a check
system: Brief desk
symbol: equipment
scene: repo
repo: ~/signal-board
skills: agent-briefs, testing
---

## Briefing

The agent stopped after its first idea because nothing told it the idea was wrong. The tests already knew. Give the agent a way to ask them.

## Objective

1. Add a `# Done when` heading to `~/brief.md`. Under it, say that `pytest -q` must pass. Put the command in backticks.
2. In `~/signal-board`, run `agent run ~/brief.md`.
3. Read the diff. If the tests pass and the change is right, commit it.

## Concept

A check the agent can run is often the most useful line in a brief. With one, the agent can see its own mistake and try again while you do something else. Without one, you are the check, and you find the mistake later.

A good check is a command with a clear yes or no: a test suite, a type checker, a build, or a script that compares output with a saved example. "Make sure it works" gives the agent nothing to run.

Ask for evidence as well: the command it ran and what the command printed. "All tests pass" is a sentence. The output shows how many tests there were.

Tests can all pass while the program won't start, so include a check that uses the program the way a person would. For a web page that might be a screenshot, and for a command, its real output.

The practice agent looks for a command in backticks under `# Done when`. Real agents read plain sentences too, but an exact command still leaves less to guess.

## Hints

1. Open the brief with `nano ~/brief.md`. Add the heading at the bottom.
2. The new lines are `# Done when` and, below it, a sentence containing the command in backticks.
3. After the run says `pytest -q` passes, read `git diff`. Then run `git commit -am "Keep long names inside their column"`.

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
repo = "~/signal-board"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
check("The agent had a command to run", any(r["commands"] for r in runs), "Under # Done when, put pytest -q in backticks.")
check("Its check passed", any(r["result"] == "checked" for r in runs), "Run the agent with the new brief.")
check("The change is committed", len(commits(repo)) > 1 and not changed(repo) and not staged(repo), "Commit the agent's change once you've read it.")
results = tests_in(repo)
check("Every test passes", results and all(value == "passed" for value in results.values()), "Run pytest -q to see what failed.")
```

## Hidden checks

```python
long = run("python3 -c \"from signalboard.labels import station_label as s; print(len(s('Northern watchtower')), len(s('Cape')))\"", cwd=repo)
expect("Every name fills exactly one column", long.out.split(), ["12", "12"], "Long names are cut to 12 characters and short ones are padded.")
```

## Solution

```bash
cd signal-board
# Unattended equivalent of the nano edit.
printf '\n# Done when\n\nEvery test passes when you run `pytest -q`.\n' >> ~/brief.md
agent run ~/brief.md
git --no-pager diff
git commit -qam "Keep long names inside their column"
```

## Restored

The second draft holds. The board prints straight columns for the first time since the long-named stations joined.
