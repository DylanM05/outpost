---
id: agree-the-plan
kind: terminal
project: signal-board
title: Agree the plan
system: Brief desk
symbol: equipment
scene: repo
repo: ~/signal-board
skills: agent-briefs, agent-context
---

## Briefing

Ines wants the board to list only the weak stations when she asks for them. It sounds simple. Two things about it aren't settled, and nobody has noticed yet.

## Objective

1. In `~/signal-board`, run `agent plan ~/brief.md`. It prints what the agent would do and what it would assume. It changes no files.
2. Find out whether the assumptions are right. The crew's habits are written down in `docs/morning.md`.
3. Settle both in `~/brief.md`. Add these two lines under `# Goal`, each with one choice after the colon:

   ```text
   Order: file, map or weakest first
   When empty: the exact line to print, or nothing
   ```

4. Run `agent plan ~/brief.md` again. When it assumes nothing, run `agent run ~/brief.md` with that same brief. If you change the brief later, plan and run again.
5. Try the program yourself with `data.csv` and with `calm.csv`, then commit the change.

## Concept

A wrong assumption costs a minute to fix in a plan. In finished code it costs a review, an explanation and another run. So for a job with several steps, or one you can't fully describe yet, ask for a plan before any code.

Many coding agents have a **plan mode** that reads the project and proposes steps without editing. You can also ask in plain words: "Don't write code yet. Tell me your plan and everything you'd have to assume."

If you don't know what you want, turn it round: "Ask me questions until you could write the specification, then write it to a file." Read that file as carefully as code. It's what the result gets checked against, and a fresh session can start from it.

Read a plan for what it assumes, what it leaves out and what it would touch that you didn't expect. Then settle each point yourself, from a document or by asking someone.

Skip this for small jobs. If you can say in one sentence what the diff should look like, a plan only adds waiting.

The practice agent reads the two labelled lines and does exactly what they say, even when that's wrong for the crew. The labels aren't magic words for real agents, which read plain sentences too. If a brief names `docs/morning.md` under `# Context`, the practice agent takes any missing line from there.

A real agent may not list every assumption, so a good plan doesn't replace the review afterwards.

## Hints

1. The two lines that start with `assume` are the ones to check. Read `docs/morning.md` with `cat`.
2. The crew reads the board aloud, so it stays in the order of the file. When nothing is weak, they still want a line on the paper.
3. Open the brief with `nano ~/brief.md` and add two lines at the end of `# Goal`: `Order: file` and `When empty: No weak stations`.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
python3 - <<'PY'
import json
start = '''"""The morning signal board."""
import csv
import sys

from .board import is_weak, rows

args = sys.argv[1:]
[path] = [arg for arg in args if arg != "--weak"]
with open(path) as file:
    readings = [(row["station"], int(row["level"])) for row in csv.DictReader(file)]
if "--weak" in args:
    readings = [(station, level) for station, level in readings if is_weak(level)]
'''
weakest = "    readings.sort(key=lambda reading: reading[1])\n"
line = "    if not readings:\n        print(<<When empty>>)\n"
end = "for line in rows(readings):\n    print(line)\n"


def attempt(order, empty):
    says = ["in the order of the file" if order == "file" else "weakest station first",
            "with the line you asked for when no station is weak" if empty else "printing nothing when no station is weak"]
    text = start + (weakest if order == "weakest first" else "") + (line if empty else "") + end
    return [{"say": "add --weak, " + ", ".join(says), "edits": [{"path": "signalboard/__main__.py", "text": text}]}]


tasks = [{
    "goal": "weak",
    "plan": ["read signalboard/__main__.py and signalboard/board.py",
             "add --weak to signalboard/__main__.py, using is_weak from board.py"],
    "decisions": [
        {"label": "Order", "assume": "list the weakest station first", "default": "weakest first",
         "can_say": "file, map or weakest first",
         "choices": {"file": r"(?:(?:keep|use|in|the|same|as|order|of|follow)\s+)*(?:file|map|data\.csv)(?:\s+order)?\.?",
                     "weakest first": r"(?:the\s+)?weakest(?:\s+stations?)?(?:[\s-]+first)?\.?"},
         "document": "docs/morning.md", "documented": "file"},
        {"label": "When empty", "assume": "print nothing at all when no station is weak", "default": "",
         "can_say": "nothing, or give the exact line to print",
         "choices": {"": r"nothing(?:\s+at\s+all)?\.?", "*": ".+"},
         "document": "docs/morning.md", "documented": "No weak stations"},
    ],
    "variants": [
        {"when": {"Order": "^file$", "When empty": "."}, "attempts": attempt("file", True)},
        {"when": {"Order": "^file$"}, "attempts": attempt("file", False)},
        {"when": {"When empty": "."}, "attempts": attempt("weakest first", True)},
    ],
    "attempts": attempt("weakest first", False),
}]
with open("/usr/local/lib/outpost/agent-tasks.json", "w") as file:
    json.dump(tasks, file)
PY
```

## Setup

```bash
player_git
cd signal-board
printf 'South hut,120\n' >> data.csv
printf 'station,level\nRidge,845\nValley relay,610\n' > calm.csv
cat > docs/morning.md <<'EOF'
# The morning reading

One person reads the board aloud and another ticks off the stations on a map.
They follow the order of the file, which is the order of the map.

An empty page once meant the printer had jammed, and nobody checked. Since then
every sheet has at least one line on it. When there are no weak stations, it says
`No weak stations`.
EOF
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git init -q
git add .
commit_as "Ines Varga" "2026-12-03 09:00" "Print the morning signal board"
cat > ~/brief.md <<'EOF'
# Goal

Add a `--weak` option. `python3 -m signalboard data.csv --weak` lists only the weak stations.

# Limits

Only change `signalboard/__main__.py`.

# Done when

Every test passes when you run `pytest -q`.
EOF
```

## Checks

```python
import json
repo = "~/signal-board"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
settled = [i for i, r in enumerate(runs) if r["result"] == "planned" and not r["assumed"]]
tries = [i for i, r in enumerate(runs) if r["result"] in ("checked", "claimed", "stopped")]
latest = runs[tries[-1]] if tries else {"result": "none", "text": ""}
check("A plan had nothing left to assume", settled,
      "Run agent plan ~/brief.md. Settle what it assumes in ~/brief.md, using docs/morning.md, and plan again.")
check("Your last run used an agreed brief",
      latest["result"] == "checked" and any(i < tries[-1] and runs[i]["text"].strip() == latest["text"].strip() for i in settled),
      "Your last run had no command to check its work. Put `pytest -q` in backticks under # Done when, then plan and run again."
      if latest["result"] == "claimed" else
      "Run agent plan ~/brief.md until it assumes nothing. Then run agent run ~/brief.md without changing the brief.")
def weak(file):
    return run(f"python3 -m signalboard {file} --weak", cwd=repo).out.splitlines()
expect("The weak stations are listed the way the crew needs", weak("data.csv"), ["Cape         19.5%  WEAK", "South hut    12.0%  WEAK"],
       "Compare the list with docs/morning.md. Correct the brief if you need to, then plan and run again.", reveal=False)
expect("A calm morning prints what the crew needs", weak("calm.csv"), ["No weak stations"],
       "Try calm.csv and compare the result with docs/morning.md. Correct the brief if you need to, then plan and run again.", reveal=False)
check("The change is committed", len(commits(repo)) > 1 and not changed(repo) and not staged(repo), "Read git diff, then commit.")
```

## Hidden checks

```python
expect("The whole board prints as before", len(run("python3 -m signalboard data.csv", cwd=repo).out.splitlines()), 4)
results = tests_in(repo)
check("Every test passes", results and all(value == "passed" for value in results.values()), "Run pytest -q.")
```

## Solution

```bash
cd signal-board
agent plan ~/brief.md
cat docs/morning.md
# Unattended equivalent of the nano edit.
sed -i 's/^# Limits/Order: file\nWhen empty: No weak stations\n\n# Limits/' ~/brief.md
agent plan ~/brief.md
agent run ~/brief.md
python3 -m signalboard data.csv --weak
python3 -m signalboard calm.csv --weak
git --no-pager diff
git commit -qam "Add --weak to the signal board"
```

## Restored

Two lines in a brief, and the morning reading still matches the map. On the first calm day the sheet says so.
