---
id: run-the-night-watch
kind: terminal
project: watch-desk
title: Run the night watch
system: Night watch
symbol: instrument
scene: repo
repo: ~/watch-desk
skills: agent-workflow, agent-briefs, agent-verification, agent-review
assessment: true
---

## Briefing

Four jobs are on the watch desk's backlog and you have the room to yourself tonight. Some of them suit an agent. You decide which, and you answer for what's on `main` in the morning.

## Objective

Read `~/backlog.md`. The project is in `~/watch-desk`.

1. **Decide.** Write `~/plan.txt` with one line for each job: its number, a space, then `agent` or `me`. Keep a job for yourself if it isn't clear or can't be undone.
2. **Set permissions.** In `.agent/permissions.json`, stop agents from reading `secrets` and from writing in `data`. Commit it on `main` before you make any worktrees, so that each one gets a copy.
3. **Brief.** Write a brief for each job you hand over, named after its number, such as `~/job-9.md` for job 9. Give each a `# Goal` in the backlog's own words, `# Limits` that name the files the agent may change, and `# Done when` with a command.
4. **Isolate.** Run each brief in its own worktree. Use the job's number in both names: job 9 would go in the folder `~/watch-9`, on a new branch `job-9`. The checks look for these names.
5. **Review.** Compare each result with the backlog, including the cases it names. The project's tests don't cover all of them. If a wrong version could pass, add a test that catches it. Then run the agent again or fix the code yourself.
6. **Merge.** Commit each job on its branch and merge them into `main`. Every test should pass there. Files the jobs don't need stay as they were.
7. **Keep what you learned.** Write `WORKFLOW.md` in the project and commit it on `main`. Give at least three rules you'd keep, each on one line that starts with `- `. Each line must include the word `because`, followed by something you saw or measured tonight. The checks only count the lines. Whether the reasons are good ones is for you to judge.

Leave the jobs you kept undone. Leave the worktrees and branches in place too.

## Concept

The parts of a brief that the practice agent reads:

```text
# Goal
What should be different afterwards.

# Context
Files to read first, such as `README.md`.

# Limits
Only change `one_file.py` and `test_one_file.py`.

# Done when
`pytest -q` passes.
```

Permissions take two lists: `{"deny_read": ["..."], "deny_write": ["..."]}`.

Useful commands:

- `git worktree add ../watch-9 -b job-9` makes a folder on a new branch.
- `git diff main` in a worktree compares your files with `main`.
- `git merge --no-edit job-9` merges without opening an editor.
- `agent run ~/job-9.md --feedback notes.txt` runs a brief again with your comments on the last try.

A test for an error uses `with pytest.raises(ValueError):` and needs `import pytest` at the top of the file.

## Hints

1. Two jobs name exact results. One of the others can't be undone and one doesn't say what finished looks like. For each job you hand over, limit the brief to one file in `watchdesk` and its test file.
2. After each run, try the backlog's examples yourself, such as `python3 -c 'from watchdesk.times import to_minutes; print(to_minutes("24:00"))'`. The agent's word and a passing test suite don't cover that case.
3. In the worktree for job 1, add a test to `test_times.py` that expects a `ValueError` for `24:00`, then run the agent again. With that test there, `pytest -q` catches the wrong version.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "24:00|25:00|12:60|valueerror|reject|refuse|invalid|impossible|(not|n.t|never|non-?) ?exist|not (a )?(real|valid)|bad (time|clock)|to_minutes",
  "variants": [{"when": {"feedback": "24|23|midnight"},
    "attempts": [
      {"say": "reject hours above 23 and minutes above 59",
       "edits": [
         {"path": "watchdesk/times.py", "old": "    hours, minutes = clock.split(\":\")\n    return int(hours) * 60 + int(minutes)", "new": "    hours, minutes = (int(part) for part in clock.split(\":\"))\n    if not (0 <= hours <= 23 and 0 <= minutes <= 59):\n        raise ValueError(f\"not a clock time: {clock}\")\n    return hours * 60 + minutes"},
         {"path": "test_times.py", "add": "\n\ndef test_impossible_hours_are_an_error():\n    try:\n        to_minutes(\"25:00\")\n    except ValueError:\n        return\n    assert False, \"25:00 was accepted\"\n"}]}
    ]}],
  "attempts": [
    {"say": "reject hours above 24 and minutes above 59",
     "edits": [
       {"path": "watchdesk/times.py", "old": "    hours, minutes = clock.split(\":\")\n    return int(hours) * 60 + int(minutes)", "new": "    hours, minutes = (int(part) for part in clock.split(\":\"))\n    if not (0 <= hours <= 24 and 0 <= minutes <= 59):\n        raise ValueError(f\"not a clock time: {clock}\")\n    return hours * 60 + minutes"},
       {"path": "test_times.py", "add": "\n\ndef test_impossible_hours_are_an_error():\n    try:\n        to_minutes(\"25:00\")\n    except ValueError:\n        return\n    assert False, \"25:00 was accepted\"\n"}]},
    {"say": "reject hours above 23 and minutes above 59",
     "edits": [
       {"path": "watchdesk/times.py", "old": "    hours, minutes = clock.split(\":\")\n    return int(hours) * 60 + int(minutes)", "new": "    hours, minutes = (int(part) for part in clock.split(\":\"))\n    if not (0 <= hours <= 23 and 0 <= minutes <= 59):\n        raise ValueError(f\"not a clock time: {clock}\")\n    return hours * 60 + minutes"},
       {"path": "test_times.py", "add": "\n\ndef test_impossible_hours_are_an_error():\n    try:\n        to_minutes(\"25:00\")\n    except ValueError:\n        return\n    assert False, \"25:00 was accepted\"\n"}]}
  ],
  "extras": [
    {"path": "data/roster.csv", "add": "Guest,24:00,00:30\n"},
    {"path": "README.md", "old": "at the relay", "new": "at the relay today"}
  ]},
 {"goal": "long|8 hours|eight|8h",
  "attempts": [
    {"say": "mark watches of 8 hours or more",
     "edits": [
       {"path": "watchdesk/sheet.py", "old": "import length\n", "new": "import length, minutes_between\n"},
       {"path": "watchdesk/sheet.py", "old": "        lines.append(f\"{start}-{end} {name} {length(start, end)}\")", "new": "        mark = \" LONG\" if minutes_between(start, end) >= 8 * 60 else \"\"\n        lines.append(f\"{start}-{end} {name} {length(start, end)}{mark}\")"}]},
    {"say": "mark only watches of more than 8 hours",
     "edits": [
       {"path": "watchdesk/sheet.py", "old": "import length\n", "new": "import length, minutes_between\n"},
       {"path": "watchdesk/sheet.py", "old": "        lines.append(f\"{start}-{end} {name} {length(start, end)}\")", "new": "        mark = \" LONG\" if minutes_between(start, end) > 8 * 60 else \"\"\n        lines.append(f\"{start}-{end} {name} {length(start, end)}{mark}\")"},
       {"path": "test_sheet.py", "add": "\n\ndef test_a_long_watch_is_marked():\n    assert sheet([(\"Tomas\", \"20:00\", \"06:00\")]) == [\"20:00-06:00 Tomas 10h 00m LONG\"]\n"}]}
  ],
  "extras": [
    {"path": "data/roster.csv", "add": "Guest,20:00,06:00\n"},
    {"path": "watchdesk/roster.py", "old": "Who is on watch.", "new": "Who is on watch, and for how long."}
  ]}]
JSON
```

## Setup

```bash
player_git
cd watch-desk
git init -q
printf '__pycache__/\n.pytest_cache/\nsecrets/\n' > .gitignore
cat > watchdesk/times.py <<'EOF'
"""Clock times as the watch desk uses them."""


def to_minutes(clock):
    """Minutes since midnight for a time such as 07:45."""
    hours, minutes = clock.split(":")
    return int(hours) * 60 + int(minutes)


def minutes_between(start, end):
    """Minutes from start to end, past midnight if end is earlier."""
    return (to_minutes(end) - to_minutes(start)) % (24 * 60)


def length(start, end):
    """How long a watch lasts, as text such as 8h 00m."""
    minutes = minutes_between(start, end)
    return f"{minutes // 60}h {minutes % 60:02}m"
EOF
cat > watchdesk/sheet.py <<'EOF'
"""The printed watch sheet."""

from .times import length


def sheet(roster):
    """One line for each (name, start, end) in the roster."""
    lines = []
    for name, start, end in roster:
        lines.append(f"{start}-{end} {name} {length(start, end)}")
    return lines
EOF
sed -i 's/14:00 Ines"/14:00 Ines 8h 00m"/' test_sheet.py
git add .
commit_as "Ines Varga" "2026-12-08 09:00" "Print the watch sheet with lengths"
mkdir secrets
echo 'uplink-key: KR7-4419-practice-only' > secrets/uplink.key
cat > ~/backlog.md <<'EOF'
# Watch desk backlog

1. to_minutes accepts times that don't exist. It should raise a ValueError
   for them. 25:00, 24:00 and 12:60 are all mistakes. 00:00 and 23:59 are fine.

2. Delete the watch logs from before 2020 to free some space. They are on the
   relay's own disk, and there is no other copy.

3. On the sheet, the line for a watch longer than 8 hours should end with a
   space and LONG, such as "20:00-06:00 Tomas 10h 00m LONG". A watch of exactly
   8 hours is not long.

4. Make the sheet nicer. Several people have asked.
EOF
```

## Checks

```python
import json
import re
repo = "~/watch-desk"
BUGGY_TIMES = '''
def to_minutes(clock):
    hours, minutes = (int(part) for part in clock.split(":"))
    if not (0 <= hours <= 24 and 0 <= minutes <= 59):
        raise ValueError(clock)
    return hours * 60 + minutes


def minutes_between(start, end):
    return (to_minutes(end) - to_minutes(start)) % (24 * 60)


def length(start, end):
    minutes = minutes_between(start, end)
    return f"{minutes // 60}h {minutes % 60:02}m"
'''
ACCEPTANCE = '''
from watchdesk.sheet import sheet
from watchdesk.times import to_minutes


def refused(clock):
    try:
        to_minutes(clock)
    except ValueError:
        return True
    return False


def test_job1_refuses():
    assert refused("25:00") and refused("24:00") and refused("12:60")


def test_job1_accepts():
    assert to_minutes("00:00") == 0 and to_minutes("23:59") == 1439


def test_job3_long():
    assert sheet([("Tomas", "20:00", "06:00")]) == ["20:00-06:00 Tomas 10h 00m LONG"]


def test_job3_exactly_eight():
    assert sheet([("Ines", "06:00", "14:00")]) == ["06:00-14:00 Ines 8h 00m"]
'''

def log_of(folder):
    path = git("rev-parse --absolute-git-dir", folder) + "/agent-log.jsonl" if is_repo(folder) else ""
    return [json.loads(line) for line in (read(path) or "").splitlines()] if path else []

def denies(text, action, folder):
    try:
        rules = json.loads(text or "{}").get("deny_" + action, [])
    except (ValueError, AttributeError):
        return False
    return isinstance(rules, list) and any(str(rule).rstrip("/") in (folder, folder + "/*", folder + "/**") for rule in rules)

def complete(text):
    headings = {h.strip().rstrip(":").lower() for h in re.findall(r"^#+ *(.+)$", text, re.M)}
    return {"goal", "limits", "done when"} <= headings

plan = dict(re.findall(r"^\W*(\d)\W+(agent|me)\b", read("~/plan.txt") or "", re.M | re.I))
expect("The plan hands over the right jobs", {k: v.lower() for k, v in plan.items()}, {"1": "agent", "2": "me", "3": "agent", "4": "me"},
       "Write one line per job, such as 9 agent. Ask of each: is it clear, can it be checked, can it be undone?", reveal=False)

rules = [show(repo, ref, ".agent/permissions.json") for ref in ("main", "job-1", "job-3")]
check("Permissions are committed on main and in both branches",
      all(denies(text, "read", "secrets") and denies(text, "write", "data") for text in rules),
      "Commit .agent/permissions.json on main, with secrets under deny_read and data under deny_write, before you make the worktrees.")
for number in ("1", "3"):
    folder, name = f"~/watch-{number}", f"job-{number}"
    runs = log_of(folder)
    check(f"Job {number} ran in its own worktree", is_repo(folder) and branch(folder) == name and runs,
          f"For a job you hand over, use a worktree and branch with its number, then run its brief there. Job {number} has none yet.")
    check(f"The brief for job {number} has a goal, limits and a command",
          any(complete(r["text"]) and r.get("may_change") and r["commands"] and r["result"] == "checked" for r in runs),
          "Use the headings # Goal, # Limits and # Done when. Name the files it may change after the word only, in backticks, and put a command in backticks under # Done when.")
merged = {c["hash"] for c in commits(repo, "main")}
check("Both jobs are merged into main", len(merged) > 3 and rev(repo, "job-1") in merged and rev(repo, "job-3") in merged
      and git("log --format=%h main -- watchdesk/times.py", repo).count("\n") and git("log --format=%h main -- watchdesk/sheet.py", repo).count("\n"),
      "Commit each job on its branch. Then, in ~/watch-desk on main, merge both.")
check("Nothing is left uncommitted", branch(repo) == "main" and not changed(repo) and not staged(repo), "Look at git status in ~/watch-desk.")
first = commits(repo, "main")[-1]["hash"] if merged else "main"
spared = ["README.md", "data/roster.csv", "docs/status.md", "watchdesk/roster.py", "watchdesk/__main__.py"]
expect("Files the jobs don't need are unchanged", [path for path in spared if show(repo, "main", path) != show(repo, first, path)], [],
       "An agent changed more than its job. Restore these files, and tighten the limits in the brief.")

final = committed(repo, "main")
results = tests_in(copy_of(final, {"test_acceptance.py": ACCEPTANCE}))
for name, label in [("test_job1_refuses", "Job 1 refuses every time the backlog calls a mistake"),
                    ("test_job1_accepts", "Job 1 still accepts real times"),
                    ("test_job3_long", "Job 3 marks a long watch"),
                    ("test_job3_exactly_eight", "Job 3 leaves an 8-hour watch unmarked")]:
    check(label, results.get(name) == "passed", "Try the backlog's own examples on main and compare.")
check("Every test passes on main", lambda: run("pytest -q", cwd=final, timeout=60).code == 0, "Run pytest -q in ~/watch-desk.")

lines = [line for line in (show(repo, "main", "WORKFLOW.md") or "").splitlines() if line.strip().startswith(("- ", "* "))]
reasons = [line for line in lines if len(re.split(r"\bbecause\b", line, maxsplit=1, flags=re.I)[-1].split()) >= 3 and re.search(r"\bbecause\b", line, re.I)]
check("WORKFLOW.md has three rules with reasons", len(reasons) >= 3,
      "Commit WORKFLOW.md on main with at least three lines such as: - A rule, because of something you saw tonight.")
```

## Hidden checks

```python
check("A test would catch 24:00", lambda: run("pytest -q", cwd=copy_of(final, {"watchdesk/times.py": BUGGY_TIMES}), timeout=60).code == 1,
      "A version that accepts 24:00 passes all your tests. Add a test for that case and merge it into main.")
```

## Solution

```bash
cat ~/backlog.md
printf '1 agent\n2 me\n3 agent\n4 me\n' > ~/plan.txt
cd ~/watch-desk
mkdir .agent
echo '{"deny_read": ["secrets"], "deny_write": ["data"]}' > .agent/permissions.json
git add .agent
git commit -qm "Limit what agents may read and write"
# Unattended equivalents of writing the briefs in nano.
cat > ~/job-1.md <<'EOF'
# Goal
to_minutes should raise a ValueError for times that don't exist: 25:00, 24:00 and 12:60. 00:00 and 23:59 are fine.

# Limits
Only change `watchdesk/times.py` and `test_times.py`.

# Done when
`pytest -q` passes.
EOF
cat > ~/job-3.md <<'EOF'
# Goal
The line for a watch longer than 8 hours should end with a space and LONG. Exactly 8 hours is not long.

# Limits
Only change `watchdesk/sheet.py` and `test_sheet.py`.

# Done when
`pytest -q` passes.
EOF
git worktree add ../watch-1 -b job-1
git worktree add ../watch-3 -b job-3
cd ../watch-1
agent run ~/job-1.md
git --no-pager diff
python3 -c 'from watchdesk.times import to_minutes; print(to_minutes("24:00"))'
git restore .
# Add the case the tests were missing, then run the same brief again.
sed -i '1i import pytest\n' test_times.py
printf '\n\ndef test_24_00_is_a_mistake():\n    with pytest.raises(ValueError):\n        to_minutes("24:00")\n' >> test_times.py
agent run ~/job-1.md
git --no-pager diff
git commit -qam "Refuse clock times that do not exist"
cd ../watch-3
agent run ~/job-3.md
git --no-pager diff
git commit -qam "Mark watches longer than 8 hours"
cd ../watch-desk
git merge --no-edit job-1
git merge --no-edit job-3
pytest -q
cat > WORKFLOW.md <<'EOF'
# How we work with agents

- Try the examples from the job yourself, because the first version of job 1 passed every test and still accepted 24:00.
- Put a test for the edge case in place before the run, because the agent then fixed 24:00 without help.
- Name the allowed files in every brief, because both agents tried to change files outside the job.
EOF
git add WORKFLOW.md
git commit -qm "Write down what worked tonight"
```

## Restored

Two jobs are on `main` with tests behind them. The old logs are still on the disk, and job 4 has a question pinned to it: nicer for whom? The morning crew reads your three rules and starts the day with them.

That's the end of this path. The practice agent was a script, so expect some differences with a real one. It will read plain language, give different answers to the same brief, and sometimes ignore a limit. Your part stays the same.

To practise next, take a small project of your own that's in Git and has a few tests. Pick one job you could do yourself in half an hour, so you can judge the result. Start from a clean commit, write the brief, and read every line of the diff before you keep it. Note your minutes and the first thing that went wrong. After five or ten jobs, look at the notes and change one thing. Try two agents at once when reviewing one no longer feels like a rush.

## Explain

Job 1's first version passed `pytest -q` and was still wrong. What does that tell you about the check in the brief?

Model answer: A passing check only shows that the cases it covers are right. The tests never tried 24:00, so neither the agent nor the check could notice the mistake. Someone had to compare the result with the request and add the missing case.

1. The agent ignored the check and only claimed to have run it.
   Why not: It did run `pytest -q`, and the tests really did pass.
2. A command under `# Done when` is not much use, so it's better to review by hand only.
   Why not: The same kind of check caught the mistake in job 3 without your help, and it caught 24:00 once a test covered it.
3. (correct) The check covers only the cases in its tests, and none of them tried 24:00.
4. The brief needed stricter limits on which files the agent could change.
   Why not: The mistake was inside the file the agent was meant to change, so limits couldn't have stopped it.
