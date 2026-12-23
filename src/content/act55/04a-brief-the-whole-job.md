---
id: brief-the-callout-list
kind: terminal
project: signal-board
title: Brief the whole job
system: First assignment
symbol: controller
scene: repo
repo: ~/signal-board
skills: agent-briefs, agent-context, agent-verification, agent-review
assessment: true
---

## Briefing

Tomas has left a request in `~/request.md`. He says what he needs in his own words, as people do. Turn it into work an agent can finish and you can trust.

This is an independent mission. Hints unlock after your second submission.

## Objective

Read `~/request.md`. Work in `~/signal-board`, and have the agent add `callouts(readings)` to `signalboard/board.py`. It takes the same `(station, level)` pairs as `rows` and returns a list of station names.

1. Find the document that says when a station needs a callout.
2. Nothing tests callouts yet. Write tests in `test_board.py` or a new `test_*.py` file beside it, and commit them before the agent runs. Use plain functions with names starting `test_` and no parameters. Between them, they must fail if `callouts`:
   - keeps the file's order instead of putting the weakest first
   - puts stations with equal levels in name order instead of the file's order
   - lists a station that is weak but doesn't need a callout.
3. Write the brief in `~/brief.md` with the headings `# Goal`, `# Context`, `# Limits` and `# Done when`. Mention callouts in the goal. Put paths and commands in backticks.
4. Run the agent with your brief until its check passes. Review the diff.
5. Commit only what Tomas asked for. Compared with the first commit, only `signalboard/board.py` and your tests may differ. Every test must pass.

## Concept

| Part of the brief | Question it answers |
| --- | --- |
| `# Goal` | What will be different, with an example if words could mislead? |
| `# Context` | Which files hold facts the agent would otherwise guess? |
| `# Limits` | What may change, and what must stay? |
| `# Done when` | Which command fails now and passes when the job is done? |

- `agent run ~/brief.md` starts a run, and `agent log` lists earlier ones.
- `git diff --stat` lists changed files. `git restore .` undoes changes to tracked files.
- If the agent stops without passing, read its last failure. Look for a missing fact in the brief before you blame the test.

## Hints

1. `grep -rn "callout" docs` finds the rule. For the order, test with stations whose file order, name order and level order all differ.
2. One list can cover all three cases: a weak station that can wait, two stations with the same low level whose names are out of alphabetical order, and a weaker one after them. Compare the whole result with `==`.
3. In the brief, name `docs/callouts.md` under `# Context`. Under `# Limits`, write: Only change `signalboard/board.py`. Under `# Done when`, give `pytest -q`. Commit your tests, then run the agent.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "call.?out",
  "variants": [
    {"when": {"any": "\\b10(\\.0)?\\s?%"},
     "attempts": [
       {"say": "list the stations below 10.0%",
        "edits": [{"path": "signalboard/board.py", "add": "\n\ndef callouts(readings):\n    \"\"\"The stations that need a callout.\"\"\"\n    return [station for station, level in readings if level < 100]\n"}]},
       {"say": "sort them by level",
        "edits": [{"path": "signalboard/board.py", "add": "\n\ndef callouts(readings):\n    \"\"\"The stations that need a callout, weakest first.\"\"\"\n    found = sorted((level, station) for station, level in readings if level < 100)\n    return [station for level, station in found]\n"}]},
       {"say": "sort by level alone, so equal levels keep their order",
        "edits": [{"path": "signalboard/board.py", "add": "\n\ndef callouts(readings):\n    \"\"\"The stations that need a callout, weakest first.\"\"\"\n    found = [reading for reading in readings if reading[1] < 100]\n    return [station for station, level in sorted(found, key=lambda reading: reading[1])]\n"}]}
     ]}
  ],
  "attempts": [
    {"say": "nothing says when a station needs a callout, so list the weak ones",
     "edits": [{"path": "signalboard/board.py", "add": "\n\ndef callouts(readings):\n    \"\"\"The stations that need a callout.\"\"\"\n    return [station for station, level in readings if is_weak(level)]\n"}]},
    {"say": "sort the weak ones by level",
     "edits": [{"path": "signalboard/board.py", "add": "\n\ndef callouts(readings):\n    \"\"\"The stations that need a callout, weakest first.\"\"\"\n    found = sorted((level, station) for station, level in readings if is_weak(level))\n    return [station for level, station in found]\n"}]},
    {"say": "sort the weak ones by level alone",
     "edits": [{"path": "signalboard/board.py", "add": "\n\ndef callouts(readings):\n    \"\"\"The stations that need a callout, weakest first.\"\"\"\n    found = [reading for reading in readings if is_weak(reading[1])]\n    return [station for station, level in sorted(found, key=lambda reading: reading[1])]\n"}]}
  ],
  "extras": [
    {"path": "signalboard/__main__.py", "old": "import rows\n", "new": "import callouts, rows\n"},
    {"path": "signalboard/__main__.py", "add": "print(\"Callouts:\", \", \".join(callouts(readings)))\n"},
    {"path": "README.md", "old": "for the ridge crew", "new": "for everyone on the ridge"}
  ]}]
JSON
```

## Setup

```bash
player_git
cd signal-board
printf 'South hut,95\nLighthouse,60\nFog bank,95\n' >> data.csv
cat > docs/callouts.md <<'EOF'
# Callouts

A station below 10.0% needs a callout: someone goes out to it the same day.
A station at 10.0% or above can wait for the weekly round, even if it's weak.
EOF
cat > docs/radio-hours.md <<'EOF'
# Radio hours

The ridge listens from 06:00 to 22:00. Send the morning reading before 07:00.
EOF
cat > AGENTS.md <<'EOF'
# Working on the signal board

- Run the tests with `pytest -q`.
- `docs` holds what the crew has agreed on.
EOF
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git init -q
git add .
commit_as "Ines Varga" "2026-12-08 09:00" "Print the morning signal board"
cat > ~/request.md <<'EOF'
Morning,

Every day I go down the board with a pencil and work out which stations need a
callout. Could the program give me that list? Just the names, worst signal
first, so I know where to send the first pair of boots. If two are equally bad,
leave them in the order the file has them. That's the order of the road.

We agreed what counts as a callout a while ago. It's written down somewhere in
the project.

Please leave the printed board exactly as it is. The valley desk copies it into
their log every morning.

Thanks,
Tomas
EOF
```

## Checks

```python
import json
repo, board = "~/signal-board", "signalboard/board.py"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
shas = [c["hash"] for c in reversed(commits(repo))]
base = show(repo, shas[0], board)
good = [r for r in runs if r["result"] == "checked"]

check("The brief names the callout document", any("docs/callouts.md" in r["read"] for r in good), "Under # Context, name the document that says when a station needs a callout.")
check("The brief sets limits", any(r["limits"] for r in good), "Under # Limits, name what may change or what must stay, with paths in backticks.")
check("The brief has its own check", any("done when" in r["text"].lower() and r["commands"] for r in good), "Under # Done when, give the test command in backticks.")

results = tests_in(repo)
passing = bool(results) and all(value == "passed" for value in results.values())
check("Every test passes", passing, "Run pytest -q to see what failed.")

def caught(body):
    # The learner's tests, run on a version of callouts with one mistake.
    code = base + "\n\ndef callouts(readings):\n" + body
    return passing and any(value.startswith("failed") for value in tests_in(copy_of(repo, {board: code})).values())

check("Your tests want the weakest first", caught("    return [s for s, n in readings if n < 100]\n"),
      "Test a list where the weakest station isn't first in the file.")
check("Your tests keep equal levels in the file's order", caught("    return [s for n, s in sorted((n, s) for s, n in readings if n < 100)]\n"),
      "Test two stations with the same level whose names aren't in alphabetical order.")
check("Your tests leave out stations that can wait", caught("    return [s for s, n in sorted(readings, key=lambda r: r[1]) if n < 200]\n"),
      "Include a station that is weak but doesn't need a callout.")

added_at = next((i for i, c in enumerate(shas) if "callouts" in (show(repo, c, board) or "")), None)
before = shas[added_at - 1] if added_at else shas[-1]
check("The tests were committed first", any("callouts" in (show(repo, before, path) or "") for path in tracked(repo, before) if path.startswith("test_")),
      "Commit your tests on their own before the agent's change.")
files = (git("diff --name-only " + shas[0] + " HEAD", repo) or "").split()
extra = [path for path in files if path != board and not (path.startswith("test_") and path.endswith(".py"))]
check("The commits hold only what was asked", board in files and not extra,
      "Leave this out: " + ", ".join(extra) if extra else "Commit the agent's change to signalboard/board.py.")
check("Nothing is left over", not changed(repo) and not staged(repo), "Commit what belongs and restore the rest.")
```

## Hidden checks

```python
def callouts(readings):
    code = "from signalboard.board import callouts\nprint(callouts(" + repr(readings) + "))\n"
    return run("python3 -", cwd=repo, input=code).out.strip()

expect("Weakest first, ties in the file's order", callouts([("South hut", 95), ("Lighthouse", 60), ("Cape", 195), ("Fog bank", 95)]), "['Lighthouse', 'South hut', 'Fog bank']")
expect("Exactly 10.0% can wait", callouts([("Ridge", 100), ("Cape", 99)]), "['Cape']", "docs/callouts.md gives the limit.")
expect("No readings", callouts([]), "[]")
expect("The printed board is unchanged", run("python3 -m signalboard data.csv", cwd=repo).out.splitlines()[-1:], ["Fog bank     9.5%  WEAK"])
```

## Solution

```bash
cd signal-board
cat ~/request.md
cat docs/callouts.md
cat > test_callouts.py <<'EOF'
from signalboard.board import callouts


def test_callouts_go_weakest_first():
    readings = [("South hut", 95), ("Cape", 195), ("Fog bank", 95), ("Lighthouse", 60)]
    assert callouts(readings) == ["Lighthouse", "South hut", "Fog bank"]
EOF
git add test_callouts.py
git commit -qm "Test which stations need a callout"
cat > ~/brief.md <<'EOF'
# Goal

Add `callouts(readings)` to the board module. It returns the names of the stations
that need a callout, weakest first. Equal levels keep the order of the readings.

# Context

`docs/callouts.md` says when a station needs a callout.

# Limits

Only change `signalboard/board.py`. The printed board stays as it is.

# Done when

`pytest -q` passes.
EOF
agent run ~/brief.md
git --no-pager diff
git commit -qam "List the stations that need a callout"
```

## Restored

Tomas gets three names in the right order and puts his pencil away. The valley desk never notices that anything changed, which is how he wanted it.

## Explain

Suppose you hand over Tomas's request before writing any tests. The agent adds `callouts`, runs `pytest -q` and reports that it passes. What has that shown?

Model answer: It shows that the behaviour covered by the old tests still works. No test calls `callouts`, so its order and its limit could both be wrong. A check has to fail before the work starts if passing is going to mean the work is done.

1. The new function works, because the agent ran a real command.
   Why not: The command was real, but none of the tests it ran calls the new function.
2. Nothing at all, because an agent's report can't be trusted.
   Why not: You can run the command yourself, and a pass does show that the old tests still hold.
3. The function returns the right stations, but perhaps in the wrong order.
   Why not: No test looks at which stations come back either.
4. (correct) Only that the behaviour the old tests cover still works.
