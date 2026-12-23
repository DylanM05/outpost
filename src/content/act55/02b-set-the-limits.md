---
id: set-the-limits
kind: terminal
project: signal-board
title: Set the limits
system: Brief desk
symbol: equipment
scene: repo
repo: ~/signal-board
skills: agent-briefs, agent-review
---

## Briefing

This time the tests pass, and Ines still sends the change back. She asked for one fix and got three. One of the extras changes which stations count as weak.

## Objective

The brief in `~/brief.md` already has a goal and a check.

1. In `~/signal-board`, run `agent run ~/brief.md` and read the diff. Note the files the goal didn't need.
2. Throw the whole change away with `git restore .`.
3. Add a `# Limits` heading to the brief that allows changes to `signalboard/labels.py` only.
4. Run the agent again. Commit once the diff holds just the fix.

## Concept

**Scope** is what a change is allowed to touch. Agents sometimes tidy things they pass on the way. Each extra edit is one more thing to review, and some change behaviour. Here the limit for a weak signal moved, and the tests stayed green because the agent edited them too.

State the boundary in the brief: "Only change `signalboard/labels.py`." You can also name what must stay: "Do not change `test_board.py`."

A limit in a brief is a request. A real agent can miss it, so still read the list of changed files. `git diff --stat` shows it at a glance.

## Hints

1. `git diff --stat` lists the changed files. Which of them has nothing to do with long names?
2. Run `git restore .` first, so the next diff starts clean. Then add the new heading with `nano ~/brief.md`.
3. Under `# Limits`, write: Only change `signalboard/labels.py`. Keep the backticks.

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
  ],
  "extras": [
    {"path": "signalboard/board.py", "old": "WEAK = 200", "new": "WEAK = 250"},
    {"path": "test_board.py", "old": "assert not is_weak(200)\n    assert is_weak(199)", "new": "assert not is_weak(250)\n    assert is_weak(249)"},
    {"path": "README.md", "old": "for the ridge crew", "new": "for everyone on the ridge"}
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

# Done when

Every test passes when you run `pytest -q`.
EOF
```

## Checks

```python
import json
repo = "~/signal-board"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
check("A run stayed inside the limits", any(r["result"] == "checked" and r["changed"] == ["signalboard/labels.py"] for r in runs),
      "Under # Limits, write: Only change `signalboard/labels.py`.")
files = git("diff --name-only HEAD~1 HEAD", repo) if len(commits(repo)) > 1 else ""
expect("The commit holds just the fix", (files or "").split(), ["signalboard/labels.py"],
       "Restore the extras, run the agent with limits, then commit.")
check("Nothing is left over", not changed(repo) and not staged(repo), "Commit the fix or restore what's left.")
results = tests_in(repo)
check("Every test passes", results and all(value == "passed" for value in results.values()), "Run pytest -q.")
```

## Solution

```bash
cd signal-board
agent run ~/brief.md
git --no-pager diff --stat
git restore .
# Unattended equivalent of the nano edit.
printf '\n# Limits\n\nOnly change `signalboard/labels.py`.\n' >> ~/brief.md
agent run ~/brief.md
git --no-pager diff --stat
git commit -qam "Keep long names inside their column"
```

## Restored

One file, one line, one reason. Ines reads the whole change in the time it takes to pour a coffee.
