---
id: name-the-document
kind: terminal
project: signal-board
title: Name the document
system: Context shelf
symbol: instrument
scene: repo
repo: ~/signal-board
skills: agent-context, agent-briefs
---

## Briefing

Fog bank's receiver is broken, and the board gives it a signal of 999.9%. Ines asked the agent to print `no reading` there. It changed South hut instead, which had answered that morning with no signal at all.

## Objective

1. In `~/signal-board`, run `agent run ~/brief.md`. Then run `python3 -m signalboard data.csv` and compare South hut and Fog bank with `data.csv`.
2. Undo the change with `git restore .`.
3. One file in `docs` says how a missing reading arrives. Find it and read it.
4. Add a `# Context` heading to `~/brief.md`, with that file's path under it in backticks. Write the path as it looks from the top of the project.
5. Run the agent again and look at the board. Commit when Fog bank says `no reading` and South hut says `0.0%`.

## Concept

**Context** is everything the agent has in front of it while it works: your brief, the files it has read and the output of its commands. When a fact is missing from that, the agent can still produce an answer. Here it guessed that 0 means "no reading". That's a sensible guess, and in this project it's wrong.

Many agents search a project on their own and might find the right page. Naming it saves the search and takes the luck out. It also beats copying the fact into the brief, because the document stays the one place to correct.

Name only the files this job needs. The whole folder would bury the one line that matters.

## Hints

1. `ls docs` lists the documents. `grep -rn "reading" docs` finds the lines that mention a reading.
2. The answer is in `docs/levels.md`. After `git restore .`, open the brief with `nano ~/brief.md`.
3. Add two lines to the brief: `# Context`, then a line saying to read `docs/levels.md` first. Keep the backticks around the path.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "reading|report|missing|999",
  "variants": [
    {"when": {"any": "9999"},
     "attempts": [
       {"say": "print no reading for the code 9999",
        "edits": [{"path": "signalboard/labels.py", "old": "such as 84.5%.\"\"\"\n", "new": "such as 84.5%.\"\"\"\n    if level == 9999:\n        return \"no reading\"\n"}]}
     ]}
  ],
  "attempts": [
    {"say": "nothing says how a missing reading looks, so treat 0 as missing",
     "edits": [{"path": "signalboard/labels.py", "old": "such as 84.5%.\"\"\"\n", "new": "such as 84.5%.\"\"\"\n    if level == 0:\n        return \"no reading\"\n"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd signal-board
printf 'South hut,0\nFog bank,9999\n' >> data.csv
cat >> docs/levels.md <<'EOF'

The gateway sends `9999` when a station gave no reading.
A level of `0` is real: the station answered, and it has no signal.
EOF
cat > docs/radio-hours.md <<'EOF'
# Radio hours

The ridge listens from 06:00 to 22:00. Send the morning reading before 07:00.
EOF
cat > docs/stations.md <<'EOF'
# Stations

Ridge, Valley relay, Cape, South hut and Fog bank report every morning.
Fog bank is only reachable by boat.
EOF
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git init -q
git add .
commit_as "Ines Varga" "2026-12-03 09:00" "Print the morning signal board"
cat > ~/brief.md <<'EOF'
# Goal

When a station gave no reading, print `no reading` in place of its level.

# Limits

Only change `signalboard/labels.py`.

# Done when

Every test passes when you run `pytest -q`.
EOF
```

## Checks

```python
import json
repo = "~/signal-board"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
check("The agent read the right document", any("docs/levels.md" in r["read"] and r["result"] == "checked" for r in runs),
      "Under # Context, put the path of the document in backticks, then run the agent.")
code = "from signalboard.labels import level_label as s; print(s(9999), s(0), s(845), sep='|')"
labels = run('python3 -c "' + code + '"', cwd=repo).out.strip().split("|")
expect("Fog bank gave no reading", labels[0], "no reading", "docs/levels.md says which number means no reading.")
expect("South hut answered with 0.0%", labels[1:2], ["0.0%"], "A level of 0 is real. Restore the agent's first change.")
check("The change is committed", len(commits(repo)) > 1 and not changed(repo) and not staged(repo), "Commit the agent's change once the board is right.")
```

## Hidden checks

```python
results = tests_in(repo)
check("Every test passes", results and all(value == "passed" for value in results.values()), "Run pytest -q.")
expect("Other levels print as before", labels[2:], ["84.5%"])
```

## Solution

```bash
cd signal-board
agent run ~/brief.md
python3 -m signalboard data.csv
git restore .
cat docs/levels.md
# Unattended equivalent of the nano edit.
printf '\n# Context\n\nRead `docs/levels.md` first.\n' >> ~/brief.md
agent run ~/brief.md
python3 -m signalboard data.csv
git --no-pager diff
git commit -qam "Print no reading when a station sent none"
```

## Restored

A boat leaves for Fog bank with a spare receiver. South hut keeps its `0.0%`, and someone walks up to look at the aerial.
