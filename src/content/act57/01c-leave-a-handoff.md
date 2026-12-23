---
id: leave-a-handoff-note
kind: terminal
project: watch-desk
title: Leave a handoff
system: Work split
symbol: equipment
scene: repo
repo: ~/watch-desk
skills: agent-workflow, agent-context
---

## Briefing

An agent spent the afternoon on the order of the night sheet and got nowhere. Its session is long and full of dead ends. A fresh agent will do the rest, but it starts with no memory of the afternoon.

## Objective

1. Read `~/session.txt`, the record of the last session.
2. In `~/watch-desk`, run `agent run ~/brief.md` and watch a fresh agent repeat the same mistakes. Put the files back with `git restore .`.
3. Write `handoff.md` in `~/watch-desk`, in 25 lines or fewer, with these four headings:
   - `# Done`: what is finished.
   - `# Next`: what to do now, including the idea nobody has tried.
   - `# Check`: the command that shows whether it works.
   - `# Failed`: what was tried and why it didn't work. Name a time that ended up in the wrong place.

   The checks look for those facts. Whether a colleague could work from the note is for you to judge.
4. In `~/brief.md`, add `` `handoff.md` `` under `# Context`. Run the agent again.
5. Read the diff and commit the fix. The note itself can stay out of the commit.

## Concept

A new session knows only what's in the files and what you tell it. A **handoff note** carries over what the last session learned, for a fresh agent, a colleague or you tomorrow.

Failed attempts are the part people leave out. They aren't in the code, because they were undone. Write what was tried and what went wrong, so nobody spends the time again.

You could keep the old session going instead. That's often fine for a short job. But an agent works from everything in its session, including wrong turns, old versions of files and output that no longer matters. As that pile grows, the useful part is harder to pick out, and an agent can drift back to an idea you already rejected. A fresh session with a short, correct note often does better.

Many tools shorten a long session by themselves: they replace the older part with a summary and carry on. This is called **compaction**. It keeps the session going, but you don't choose what the summary leaves out. A limit you mentioned in passing may be gone. Put anything that has to survive in a file.

You can ask the agent to draft the note before you close its session. Check it against the code first: a wrong note misleads the next agent from its first step.

The practice agent only looks for the untried idea under `# Next`. A real one reads all of it, and may still need steering.

## Hints

1. Use `less ~/session.txt`. Two ideas failed and one was never tried. Which facts would you want if you had missed the afternoon?
2. Create the note with `nano handoff.md`. Under `# Failed`, name both orders that were tried and the time that ended up in the wrong place. Under `# Next`, say how to count the minutes.
3. The untried idea is to order watches by minutes since 18:00, so that 02:00 counts as 8 hours. The check is `pytest -q`. In the brief, add `# Context` with `handoff.md` in backticks below it.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "order|night|18:00|evening|sheet",
  "variants": [{"when": {"context": "(?is)(?:^|\\n)#+\\s*next\\b[^\\n]*\\n(?:(?!\\n#).)*?(?:(?:since|after|past|from|relative|offset|shift|wrap|modulo|minus|subtract|count|begin|%)(?:(?!\\n#).)*?(?:18:00|1080|evening|6 ?pm)|(?:18:00|1080|evening|6 ?pm)(?:(?!\\n#).)*?(?:since|after|past|relative|offset|shift|wrap|modulo|minus|subtract|count|%))"},
    "attempts": [
      {"say": "skip what already failed, and order by minutes since 18:00",
       "edits": [{"path": "watchdesk/sheet.py", "old": "    return list(roster)", "new": "    return sorted(roster, key=lambda watch: (to_minutes(watch[1]) - EVENING) % (24 * 60))"}]}
    ]}],
  "attempts": [
    {"say": "sort by start time",
     "edits": [{"path": "watchdesk/sheet.py", "old": "    return list(roster)", "new": "    return sorted(roster, key=lambda watch: to_minutes(watch[1]))"}]},
    {"say": "sort by start time, latest first",
     "edits": [{"path": "watchdesk/sheet.py", "old": "    return list(roster)", "new": "    return sorted(roster, key=lambda watch: to_minutes(watch[1]), reverse=True)"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd watch-desk
git init -q
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git add .
commit_as "Ines Varga" "2026-12-03 09:00" "Print the watch sheet"
cat > watchdesk/sheet.py <<'EOF'
"""The printed watch sheet."""

from .times import to_minutes

EVENING = 18 * 60


def night_order(roster):
    """The watches in the order they start, counting from 18:00."""
    return list(roster)


def sheet(roster):
    """One line for each (name, start, end) in the roster."""
    lines = []
    for name, start, end in roster:
        lines.append(f"{start}-{end} {name}")
    return lines
EOF
cat > test_sheet.py <<'EOF'
from watchdesk.sheet import night_order, sheet


def test_one_line_for_each_watch():
    assert sheet([("Ines", "06:00", "14:00")]) == ["06:00-14:00 Ines"]


def test_night_order_begins_at_18():
    night = [("Mara", "02:00", "06:00"), ("Tomas", "22:00", "02:00"), ("Ines", "18:00", "22:00")]
    assert [name for name, start, end in night_order(night)] == ["Ines", "Tomas", "Mara"]
EOF
git add .
commit_as "Ines Varga" "2026-12-03 14:10" "Add night_order and its test, not working yet"
cat > ~/session.txt <<'EOF'
14:02  Task: put the night sheet in the order the watches start, from 18:00 on.
14:06  Read README.md, watchdesk/times.py, watchdesk/roster.py, data/roster.csv.
14:10  Added night_order to watchdesk/sheet.py and a test for it. Committed.
       night_order gives the roster back unchanged for now.
14:15  Ran pytest -q. 1 failed: test_night_order_begins_at_18. Expected so far.
14:21  Wondered whether data/roster.csv should change instead. No. The crew
       edits that file by hand.
14:30  Tried sorting by start time. pytest -q: 1 failed.
       02:00 comes out first. It belongs after 22:00.
14:41  Read watchdesk/roster.py again. Not related.
14:52  Tried sorting by start time, latest first. pytest -q: 1 failed.
       22:00 comes out before 18:00.
15:05  Went back to sorting by start time to be sure. Same failure. Undid it.
15:20  Idea: 02:00 is 8 hours after 18:00. Order by minutes since 18:00,
       wrapping around at midnight. Not tried yet.
15:22  Session is full. Stopping here.
EOF
cat > ~/brief.md <<'EOF'
# Goal

`night_order` should return the watches in the order they start, counting from 18:00 in the evening.

# Limits

Only change `watchdesk/sheet.py`.

# Done when

`pytest -q` passes.
EOF
```

## Checks

```python
import json
import re
repo = "~/watch-desk"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
note = read(repo + "/handoff.md") or ""
parts, name = {}, ""
for line in note.splitlines():
    heading = re.match(r"#+\s*(.+?):?\s*$", line)
    if heading:
        name = heading.group(1).lower()
    elif line.strip():
        parts[name] = parts.get(name, "") + line + "\n"

check("You saw a fresh agent repeat the mistakes", any(r["result"] == "stopped" for r in runs), "Run agent run ~/brief.md before you write the note.")
check("The note has all four parts", all(parts.get(part) for part in ("done", "next", "check", "failed")),
      "Write something under # Done, # Next, # Check and # Failed in ~/watch-desk/handoff.md.")
check("The note is short", 0 < len(note.splitlines()) <= 25, "Keep handoff.md to 25 lines or fewer. The next agent doesn't need the whole afternoon.")
check("It gives the check as a command", "pytest" in parts.get("check", ""), "Under # Check, write the command from the session.")
check("It says what went wrong", len(parts.get("failed", "").split()) >= 5
      and re.search(r"\b(0?2|18|22):00|\b(2 ?am|10 ?pm|6 ?pm)\b|midnight", parts.get("failed", ""), re.I),
      "Under # Failed, say which orders were tried and which time landed in the wrong place.")
check("A fresh agent finished with the note", any(r["result"] == "checked" and "handoff.md" in r["text"] for r in runs),
      "Name `handoff.md` under # Context in ~/brief.md. Under # Next, say to order by minutes since 18:00. Then run the agent again.")
check("The fix is committed", len(commits(repo)) > 2 and not changed(repo) and not staged(repo), "Commit watchdesk/sheet.py once you've read the diff.")
results = tests_in(repo)
check("Every test passes", results and all(value == "passed" for value in results.values()), "Run pytest -q.")
```

## Solution

```bash
less ~/session.txt | tail -n 5
cd watch-desk
agent run ~/brief.md
git restore .
# Unattended equivalent of writing the note in nano.
cat > handoff.md <<'EOF'
# Done
night_order exists in watchdesk/sheet.py, and test_sheet.py tests it. Both are committed.
It still returns the roster unchanged.

# Next
Order the watches by minutes since 18:00, wrapping at midnight. Nobody has tried this yet.

# Check
pytest -q

# Failed
Sorting by start time puts 02:00 first.
Sorting latest first puts 22:00 before 18:00.
EOF
printf '\n# Context\n\nRead `handoff.md` first.\n' >> ~/brief.md
agent run ~/brief.md
git --no-pager diff
git commit -qam "Order the night sheet from 18:00"
```

## Restored

An afternoon fits on half a page. The fresh agent reads it and gets the order right on its first try.
