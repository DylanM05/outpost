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
3. Put both decisions in `~/brief.md`, in your own words. Use the word `order` for the first one, and give the exact line to print for the second.
4. Run `agent plan ~/brief.md` again. When it assumes nothing, run `agent run ~/brief.md`.
5. Try the program yourself with `data.csv` and with `calm.csv`, then commit the change.

## Concept

A wrong assumption costs a minute to fix in a plan. In finished code it costs a review, an explanation and another run. So for a job with several steps, or one you can't fully describe yet, ask for a plan before any code.

Many coding agents have a **plan mode** that reads the project and proposes steps without editing. You can also ask in plain words: "Don't write code yet. Tell me your plan and everything you'd have to assume."

If you don't know what you want, turn it round: "Ask me questions until you could write the specification, then write it to a file." Read that file as carefully as code. It's what the result gets checked against, and a fresh session can start from it.

Read a plan for what it assumes, what it leaves out and what it would touch that you didn't expect. Then settle each point yourself, from a document or by asking someone.

Skip this for small jobs. If you can say in one sentence what the diff should look like, a plan only adds waiting.

A real agent may not list every assumption, so a good plan doesn't replace the review afterwards.

## Hints

1. The two lines that start with `assume` are the ones to check. Read `docs/morning.md` with `cat`.
2. The crew reads the board aloud, so it stays in the order of the file. When nothing is weak, they still want a line on the paper.
3. Open the brief with `nano ~/brief.md` and add under `# Goal`: Keep the stations in the same order as the file. When no station is weak, print `No weak stations`.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[
 {
  "goal": "weak",
  "plan": [
   {
    "step": "read signalboard/__main__.py and signalboard/board.py"
   },
   {
    "step": "add --weak to signalboard/__main__.py, using is_weak from board.py"
   },
   {
    "step": "run pytest -q"
   },
   {
    "assume": "list the weakest station first",
    "unless": "\\border\\b"
   },
   {
    "assume": "print nothing at all when no station is weak",
    "unless": "no weak stations"
   }
  ],
  "variants": [
   {
    "when": {
     "any": "(?s)(?=.*\\border\\b)(?=.*no weak stations)"
    },
    "attempts": [
     {
      "say": "add --weak, with both decisions from the brief",
      "edits": [
       {
        "path": "signalboard/__main__.py",
        "text": "\"\"\"The morning signal board.\"\"\"\nimport csv\nimport sys\n\nfrom .board import is_weak, rows\n\nargs = sys.argv[1:]\nwith open(args[0]) as file:\n    readings = [(row[\"station\"], int(row[\"level\"])) for row in csv.DictReader(file)]\nif \"--weak\" in args:\n    readings = [(station, level) for station, level in readings if is_weak(level)]\n    if not readings:\n        print(\"No weak stations\")\nfor line in rows(readings):\n    print(line)\n"
       }
      ]
     }
    ]
   },
   {
    "when": {
     "any": "(?s)(?=.*\\border\\b)"
    },
    "attempts": [
     {
      "say": "add --weak in the order from the brief, and print nothing when no station is weak",
      "edits": [
       {
        "path": "signalboard/__main__.py",
        "text": "\"\"\"The morning signal board.\"\"\"\nimport csv\nimport sys\n\nfrom .board import is_weak, rows\n\nargs = sys.argv[1:]\nwith open(args[0]) as file:\n    readings = [(row[\"station\"], int(row[\"level\"])) for row in csv.DictReader(file)]\nif \"--weak\" in args:\n    readings = [(station, level) for station, level in readings if is_weak(level)]\nfor line in rows(readings):\n    print(line)\n"
       }
      ]
     }
    ]
   },
   {
    "when": {
     "any": "(?s)(?=.*no weak stations)"
    },
    "attempts": [
     {
      "say": "add --weak with the message from the brief, weakest station first",
      "edits": [
       {
        "path": "signalboard/__main__.py",
        "text": "\"\"\"The morning signal board.\"\"\"\nimport csv\nimport sys\n\nfrom .board import is_weak, rows\n\nargs = sys.argv[1:]\nwith open(args[0]) as file:\n    readings = [(row[\"station\"], int(row[\"level\"])) for row in csv.DictReader(file)]\nif \"--weak\" in args:\n    readings = sorted([(station, level) for station, level in readings if is_weak(level)], key=lambda reading: reading[1])\n    if not readings:\n        print(\"No weak stations\")\nfor line in rows(readings):\n    print(line)\n"
       }
      ]
     }
    ]
   }
  ],
  "attempts": [
   {
    "say": "add --weak, weakest station first",
    "edits": [
     {
      "path": "signalboard/__main__.py",
      "text": "\"\"\"The morning signal board.\"\"\"\nimport csv\nimport sys\n\nfrom .board import is_weak, rows\n\nargs = sys.argv[1:]\nwith open(args[0]) as file:\n    readings = [(row[\"station\"], int(row[\"level\"])) for row in csv.DictReader(file)]\nif \"--weak\" in args:\n    readings = sorted([(station, level) for station, level in readings if is_weak(level)], key=lambda reading: reading[1])\nfor line in rows(readings):\n    print(line)\n"
     }
    ]
   }
  ]
 }
]
JSON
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
plans = [i for i, r in enumerate(runs) if r["result"] == "planned"]
done = [i for i, r in enumerate(runs) if r["result"] == "checked"]
check("You asked for a plan first", plans and (not done or plans[0] < done[0]), "Run agent plan ~/brief.md before agent run.")
check("The last plan had nothing left to assume", plans and not runs[plans[-1]]["assumed"],
      "Settle both assumptions in ~/brief.md from docs/morning.md. Then run agent plan again.")
def weak(file):
    return run(f"python3 -m signalboard {file} --weak", cwd=repo).out.splitlines()
expect("Weak stations keep the order of the file", weak("data.csv"), ["Cape         19.5%  WEAK", "South hut    12.0%  WEAK"],
       "Say in the brief which order to keep, then run the agent again.")
expect("A calm morning still prints a line", weak("calm.csv"), ["No weak stations"], "Give the exact line in the brief. It's in docs/morning.md.")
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
sed -i '/lists only the weak stations/a Keep the stations in the same order as the file. When no station is weak, print `No weak stations`.' ~/brief.md
agent plan ~/brief.md
agent run ~/brief.md
python3 -m signalboard data.csv --weak
python3 -m signalboard calm.csv --weak
git --no-pager diff
git commit -qam "Add --weak to the signal board"
```

## Restored

Two lines in a brief, and the morning reading still matches the map. On the first calm day the sheet says so.
