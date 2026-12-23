---
id: review-terminal-commits-two-jobs-two-commits
kind: terminal
title: Split two jobs
system: Commit upkeep
symbol: controller
scene: repo
repo: ~/pumps
skills: commits
reviewSkill: commits
prerequisite: keep-secrets-out
---

## Briefing

You fixed the pump and changed the roster in the same hour. Ines wants to send the pump fix to the valley without the roster, so they can't share a commit.

## Objective

Your changes in `~/pumps` aren't committed yet. Make two commits on `main`, in this order:

1. `Stop the pump at 90 liters`, with the change to `pump.py` and the new file `test_pump.py`
2. `Add Pell to the roster`, with the change to `roster.txt`

Don't change what is in the files.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. `git status` shows three files. Decide which belong to the first job before you stage anything.
2. `git add` can take several file names, and a new file needs it just as a changed one does. `git diff --staged` shows changes about to be committed.
3. Run `git add pump.py test_pump.py`, then `git commit -m "Stop the pump at 90 liters"`. Do the same for `roster.txt` with its own message.

## Setup

```bash
player_git
mkdir pumps
cd pumps
git init -q
printf 'def should_stop(liters):\n    return liters >= 100\n' > pump.py
printf 'lead=Ines\n' > roster.txt
git add .
commit_as "Ines Varga" "2026-12-01 09:00" "Start the pump program"
printf 'def should_stop(liters):\n    return liters >= 90\n' > pump.py
printf 'from pump import should_stop\n\n\ndef test_stops_at_90():\n    assert should_stop(90)\n' > test_pump.py
printf 'lead=Ines\nnight=Pell\n' > roster.txt
```

## Checks

```python
REPO = "~/pumps"
FILES = lambda ref: sorted(git("show --format= --name-only " + ref, REPO).split())
expect(
    "Two new commits, in order",
    lambda: [c["message"] for c in commits(REPO, "main")],
    ["Add Pell to the roster", "Stop the pump at 90 liters", "Start the pump program"],
    "Commit the pump fix first, then the roster.",
)
expect("The first has only the pump files", lambda: FILES("main~1"), ["pump.py", "test_pump.py"], "Stage pump.py and test_pump.py, and nothing else.")
expect("The second has only the roster", lambda: FILES("main"), ["roster.txt"], "Leave roster.txt for the second commit.")
expect(
    "The changes are the ones you started with",
    lambda: [show(REPO, "main", "pump.py"), show(REPO, "main", "test_pump.py"), show(REPO, "main", "roster.txt")],
    ["def should_stop(liters):\n    return liters >= 90\n", "from pump import should_stop\n\n\ndef test_stops_at_90():\n    assert should_stop(90)\n", "lead=Ines\nnight=Pell\n"],
    "Commit the files as they were. Start over to get them back.",
    reveal=False,
)
expect("Nothing is left over", lambda: status(REPO), [], "Commit all three files.")
```

## Solution

```bash
cd pumps
git status
git add pump.py test_pump.py
git diff --staged --stat
git commit -m "Stop the pump at 90 liters"
git add roster.txt
git commit -m "Add Pell to the roster"
git --no-pager log --stat
```

## Restored

Ines sends the valley one commit with the fix and its test. The roster stays home.
