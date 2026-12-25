---
id: trim-the-notes
kind: terminal
project: signal-board
title: Trim the notes
system: Context shelf
symbol: instrument
scene: repo
repo: ~/signal-board
skills: agent-context, agent-review
---

## Briefing

Everyone added a line to `AGENTS.md`, and nobody took one out. The board now marks one station as weak, and the agent's new total says there are two.

## Objective

1. In `~/signal-board`, run `agent run ~/brief.md`. Then run `python3 -m signalboard data.csv` and compare the total with the marks above it.
2. Undo the change with `git restore .`.
3. Two lines in `AGENTS.md` disagree about a station at exactly 20.0%. Use `docs/levels.md` and `test_board.py` to decide which is right.
4. Correct or delete the wrong line. Then cut the file to 15 lines or fewer, counting blank ones. Keep the test command, and keep the line that points to `docs/levels.md`. Commit it.
5. Run the agent again with the same brief. Commit once the total matches the marks.

## Concept

Notes go stale when the project changes and they don't. An agent has no memory of the change. It can take an old line as seriously as a new one, and when two lines disagree it may follow either.

Settle it with something that's kept up to date: a test, the code, or the document where the decision was made. Then fix the notes, because a correction in one brief is gone by the next run.

Length does harm as well. The notes take up room on every run, and a rule among forty lines is easier to miss than one among ten. For each line, ask whether an agent would get something wrong without it. If the answer is no, cut it. Review the file like code, and change it in the same commit as whatever made it wrong.

## Hints

1. `grep -n "20.0%" AGENTS.md` shows both lines. Compare them with `docs/levels.md`.
2. A station at exactly 20.0% is fine, so the line under "From the old gateway" is wrong. Nothing else in that section helps with today's work either.
3. Open the file with `nano AGENTS.md`. Ctrl+K cuts a whole line. Keep the lines about `pytest -q` and `docs/levels.md`, and check the length with `wc -l AGENTS.md`.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "weak|total|count|how many",
  "variants": [
    {"when": {"notes": "(exactly|at|or) 20(\\.0)?% (counts as|is) weak|20(\\.0)?% or (less|lower|below)"},
     "attempts": [
       {"say": "count the weak stations, with 20.0% as weak",
        "edits": [{"path": "signalboard/board.py", "add": "\n\ndef weak_count(readings):\n    \"\"\"How many stations are weak.\"\"\"\n    return sum(level <= WEAK for _, level in readings)\n"},
                  {"path": "signalboard/__main__.py", "old": "import rows\n", "new": "import rows, weak_count\n"},
                  {"path": "signalboard/__main__.py", "add": "print(f\"Weak stations: {weak_count(readings)}\")\n"}]}
     ]}
  ],
  "attempts": [
    {"say": "count the stations that is_weak picks out",
     "edits": [{"path": "signalboard/board.py", "add": "\n\ndef weak_count(readings):\n    \"\"\"How many stations are weak.\"\"\"\n    return sum(is_weak(level) for _, level in readings)\n"},
               {"path": "signalboard/__main__.py", "old": "import rows\n", "new": "import rows, weak_count\n"},
               {"path": "signalboard/__main__.py", "add": "print(f\"Weak stations: {weak_count(readings)}\")\n"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd signal-board
cat > AGENTS.md <<'EOF'
# Working on the signal board

Welcome to the signal board. Please read all of this carefully.

- This is a Python project.
- Write clean, readable code.
- Use good names for variables.
- Run the tests with `pytest -q`.
- A station below 20.0% is weak. `docs/levels.md` has the details.

# Files

- `README.md` is the readme.
- `data.csv` has the data.
- `signalboard/board.py` makes the rows.
- `signalboard/labels.py` makes the labels.
- `signalboard/__main__.py` runs the program.
- `test_board.py` tests the board.
- `test_labels.py` tests the labels.

# From the old gateway

- The gateway restarts at 03:00.
- It rounds levels down.
- A station at exactly 20.0% counts as weak.
- Ask Mara for the gateway password.

# History

- The first board was a sheet of paper.
- Then it was a spreadsheet.
- We moved to Python in the spring.
- The spreadsheet is gone now.

# Reminders

- Think before you code.
- Double-check your work.
- Be careful with the columns.
EOF
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git init -q
git add .
commit_as "Ines Varga" "2026-12-07 09:00" "Print the morning signal board"
cat > ~/brief.md <<'EOF'
# Goal

After the last row, print how many stations are weak, such as `Weak stations: 3`.

# Limits

Only change `signalboard/board.py` and `signalboard/__main__.py`.

# Done when

Every test passes when you run `pytest -q`.
EOF
```

## Checks

```python
import json, re
repo = "~/signal-board"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
notes = show(repo, "HEAD", "AGENTS.md") or ""
wrong = r"(exactly|at|or) 20(\.0)?% (counts as|is) weak|20(\.0)?% or (less|lower|below)"
check("The wrong line is gone", notes.strip() and not re.search(wrong, notes, re.I), "A station at exactly 20.0% is fine. Correct the line that says otherwise, and commit.")
check("The notes are 15 lines or fewer", 0 < len(notes.strip().splitlines()) <= 15, "Cut what the code or the README already shows. wc -l AGENTS.md counts the lines.")
check("They still give the test command", "pytest" in notes, "Keep the line about pytest -q.")
check("They still point to the levels document", "docs/levels.md" in notes, "Keep the line that names docs/levels.md.")
check("The agent ran", any(r["result"] == "checked" for r in runs), "Run agent run ~/brief.md.")
board = run("python3 -m signalboard data.csv", cwd=repo).out.splitlines()
expect("The total matches the marks", board[-1:], ["Weak stations: 1"], "Fix the notes, restore the first change and run the agent again.")
check("Everything is committed", len(commits(repo)) > 1 and not changed(repo) and not staged(repo), "Commit the notes, then the agent's change.")
```

## Hidden checks

```python
run("printf 'station,level\\nA,200\\nB,199\\nC,0\\nD,201\\n' > /tmp/weak.csv")
expect("Another morning's readings", run("python3 -m signalboard /tmp/weak.csv", cwd=repo).out.splitlines()[-1:], ["Weak stations: 2"])
results = tests_in(repo)
check("Every test passes", results and all(value == "passed" for value in results.values()), "Run pytest -q.")
```

## Solution

```bash
cd signal-board
agent run ~/brief.md
python3 -m signalboard data.csv
git restore .
grep -n "20.0%" AGENTS.md
cat docs/levels.md
# Unattended equivalent of cutting the lines in nano.
printf '# Working on the signal board\n\n- Run the tests with `pytest -q`.\n- A station below 20.0%% is weak. `docs/levels.md` has the details.\n' > AGENTS.md
git commit -qam "Cut the project notes to what every job needs"
agent run ~/brief.md
python3 -m signalboard data.csv
git --no-pager diff
git commit -qam "Print how many stations are weak"
```

## Restored

The notes fit on half a screen, and the total agrees with the marks. Valley relay, steady at exactly 20.0%, is taken off the repair list.
