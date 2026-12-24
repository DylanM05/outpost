---
id: write-project-notes
kind: terminal
project: signal-board
title: Write it down once
system: Context shelf
symbol: instrument
scene: repo
repo: ~/signal-board
skills: agent-context, agent-workflow
---

## Briefing

Every brief on this project ends with the same two reminders: run the tests, and add a line to the changelog. Today's two briefs forgot both. Put the reminders where every run will find them.

## Objective

Leave `~/brief-cap.md` and `~/brief-align.md` as they are.

1. In `~/signal-board`, run `agent run ~/brief-cap.md`. Look at the diff and run `pytest -q`. A test fails, and `CHANGELOG.md` hasn't changed. Undo it with `git restore .`.
2. Create `AGENTS.md` at the top of the project, in 15 lines or fewer. Say how to run the tests, with `pytest -q` in backticks. Say that every change adds a line to `CHANGELOG.md`. Commit the file.
3. Run the agent with `~/brief-cap.md` again. Read the diff and commit it.
4. Run it with `~/brief-align.md`. Read the diff and commit it.

## Concept

Project notes are a file that a coding agent reads at the start of every run. They hold what's true for every job here. The brief holds what's true for this one.

Tools look for different file names. Many read `AGENTS.md`. As of December 2026, Claude Code looks for `CLAUDE.md` first and reads `AGENTS.md` if there isn't one. Check your tool's documentation, because these details change. If you use two tools, keep the facts in one file and have the other point to it.

Good notes hold what an agent can't easily work out from the code: the exact test command, a rule the team follows, where a decision is written down. Leave out what the code already shows. The notes are read on every run, so each extra line competes with the ones that matter.

Don't expect too much of the file. In a 2026 study from ETH Zurich, notes made runs over 20% more expensive on average and didn't clearly raise the number of jobs solved. Notes that people wrote did better than notes an agent generated, and a tour of the project didn't help agents find the right files sooner. So write a few lines yourself, about things nobody could guess.

Like a limit in a brief, a note is a request. A real agent can miss it.

## Hints

1. Run `git restore .`, then `nano AGENTS.md`. Two sentences are enough.
2. One line could be: Run the tests with `pytest -q`. Another could be: Add a line to `CHANGELOG.md` for every change.
3. `AGENTS.md` is a new file, so commit it with `git add AGENTS.md` and `git commit -m "Add project notes"`. Then run each brief and commit after each one with `git commit -am`.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "100|above|cap",
  "variants": [
    {"when": {"notes": "change.?log"},
     "attempts": [
       {"say": "cap the level at 100, and note it in the changelog",
        "edits": [{"path": "signalboard/labels.py", "old": "such as 84.5%.\"\"\"\n", "new": "such as 84.5%.\"\"\"\n    level = min(level, 100)\n"},
                  {"path": "CHANGELOG.md", "add": "- Levels above 100% print as 100.0%.\n"}]},
       {"say": "cap it at 1000, because levels are in tenths",
        "edits": [{"path": "signalboard/labels.py", "old": "such as 84.5%.\"\"\"\n", "new": "such as 84.5%.\"\"\"\n    level = min(level, 1000)\n"},
                  {"path": "CHANGELOG.md", "add": "- Levels above 100% print as 100.0%.\n"}]}
     ]}
  ],
  "attempts": [
    {"say": "cap the level at 100",
     "edits": [{"path": "signalboard/labels.py", "old": "such as 84.5%.\"\"\"\n", "new": "such as 84.5%.\"\"\"\n    level = min(level, 100)\n"}]},
    {"say": "cap it at 1000, because levels are in tenths",
     "edits": [{"path": "signalboard/labels.py", "old": "such as 84.5%.\"\"\"\n", "new": "such as 84.5%.\"\"\"\n    level = min(level, 1000)\n"}]}
  ]},
 {"goal": "align|line up|below 10|column",
  "variants": [
    {"when": {"notes": "change.?log"},
     "attempts": [
       {"say": "pad every level to six characters, and note it in the changelog",
        "edits": [{"path": "signalboard/labels.py", "old": ":.1f}%", "new": ":6.1f}%"},
                  {"path": "CHANGELOG.md", "add": "- Levels below 10% line up with the others.\n"}]},
       {"say": "pad to the width of 84.5 instead",
        "edits": [{"path": "signalboard/labels.py", "old": ":.1f}%", "new": ":4.1f}%"},
                  {"path": "CHANGELOG.md", "add": "- Levels below 10% line up with the others.\n"}]}
     ]}
  ],
  "attempts": [
    {"say": "pad every level to six characters",
     "edits": [{"path": "signalboard/labels.py", "old": ":.1f}%", "new": ":6.1f}%"}]},
    {"say": "pad to the width of 84.5 instead",
     "edits": [{"path": "signalboard/labels.py", "old": ":.1f}%", "new": ":4.1f}%"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd signal-board
printf 'South hut,95\nLighthouse,1004\n' >> data.csv
cat > CHANGELOG.md <<'EOF'
# Changes

Newest last.

- Stations below 20.0% are marked WEAK.
- Names that are too long are cut to fit.
EOF
sed -i 's/return name.ljust(WIDTH)/return name[:WIDTH].ljust(WIDTH)/' signalboard/labels.py
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git init -q
git add .
commit_as "Ines Varga" "2026-12-04 09:00" "Print the morning signal board"
cat > ~/brief-cap.md <<'EOF'
# Goal

A level above 100% should print as `100.0%`.

# Limits

Do not change `test_labels.py` or `test_board.py`.
EOF
cat > ~/brief-align.md <<'EOF'
# Goal

A level below 10% is one character short. Pad it on the left, so it lines up
with levels such as `84.5%`.

# Limits

Do not change `test_labels.py` or `test_board.py`.
EOF
```

## Checks

```python
import json, re
repo = "~/signal-board"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
notes = show(repo, "HEAD", "AGENTS.md") or ""
check("AGENTS.md is committed", notes.strip(), "Create AGENTS.md at the top of the project, then git add it and commit.")
check("It gives the test command", "pytest" in notes, "Write the command in backticks: `pytest -q`.")
check("It asks for a changelog line", re.search(r"change.?log", notes, re.I), "Say that every change adds a line to CHANGELOG.md.")
check("It's 15 lines or fewer", notes.strip() and len(notes.strip().splitlines()) <= 15, "Keep only what every job on this project needs.")

def notes_did_it(word):
    # A checked run whose own brief mentions neither rule.
    return any(r["result"] == "checked" and word in r["text"] and "CHANGELOG.md" in r["changed"]
               and not re.search(r"pytest|change.?log|done when", r["text"], re.I) for r in runs)

check("The first brief worked with the notes", notes_did_it("above 100%"), "Run agent run ~/brief-cap.md once AGENTS.md is in place. Leave the brief as it was.")
check("The second brief worked with the notes", notes_did_it("below 10%"), "Run agent run ~/brief-align.md. Leave the brief as it was.")
code = "from signalboard.labels import level_label as s; print(s(1004), s(95), s(845), sep='|')"
expect("Both changes work", run('python3 -c "' + code + '"', cwd=repo).out.rstrip("\n").split("|"), ["100.0%", " 9.5%", "84.5%"],
       "Run each brief and keep both changes.")
log = show(repo, "HEAD", "CHANGELOG.md") or ""
check("The changelog has both lines", "above 100%" in log and "below 10%" in log.lower(), "The agent adds a line on each run once the notes ask for it.")
check("Everything is committed", not changed(repo) and not staged(repo), "Commit after each run.")
```

## Hidden checks

```python
results = tests_in(repo)
check("Every test passes", results and all(value == "passed" for value in results.values()), "Run pytest -q.")
```

## Solution

```bash
cd signal-board
agent run ~/brief-cap.md
git --no-pager diff
pytest -q
git restore .
# Unattended equivalent of writing the file in nano.
printf '# Working on the signal board\n\n- Run the tests with `pytest -q`.\n- Add a line to `CHANGELOG.md` for every change.\n' > AGENTS.md
git add AGENTS.md
git commit -qm "Add project notes"
agent run ~/brief-cap.md
git --no-pager diff
git commit -qam "Print levels above 100% as 100.0%"
agent run ~/brief-align.md
git --no-pager diff
git commit -qam "Line up levels below 10%"
```

## Restored

Two changes land with their tests green and their lines in the changelog. The next person to write a brief can forget both reminders and still get them.
