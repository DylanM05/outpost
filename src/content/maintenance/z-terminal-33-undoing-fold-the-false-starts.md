---
id: review-terminal-undoing-fold-the-false-starts
kind: terminal
title: Fold up the false starts
system: Undo upkeep
symbol: controller
scene: repo
repo: ~/mast
skills: undoing
reviewSkill: undoing
prerequisite: undo-the-last-commit
---

## Briefing

The gale limit took you three commits: a first try, a typo and a fix for the typo. Nobody else has them yet, and the crew wants to read one clean change.

## Objective

In `~/mast`, replace your last three commits with a single one, with the message `Add the gale limit`. It should come straight after `Add the night schedule`, and leave every file exactly as it is now.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. `git log --oneline` shows how many commits to undo, and which one has to stay.
2. A soft reset moves the branch back but keeps every change staged. It can go back more than one commit.
3. `git reset --soft HEAD~3`, then `git commit -m "Add the gale limit"`.

## Setup

```bash
player_git
mkdir mast
cd mast
git init -q
printf 'height=30\n' > mast.conf
git add mast.conf
commit_as "Ines Varga" "2026-12-01 09:00" "Add the mast settings"
printf 'night=22:00-06:00\n' > schedule.txt
git add schedule.txt
commit_as "Mara Okafor" "2026-12-02 10:00" "Add the night schedule"
printf 'height=30\ngale=60\n' > mast.conf
git add mast.conf
commit_as Ranger "2026-12-03 08:00" "Try a gale limit"
printf 'height=30\ngale=755\n' > mast.conf
printf 'Lower the mast in a gale.\n' > gale.txt
git add .
commit_as Ranger "2026-12-03 08:20" "Raise it"
printf 'height=30\ngale=75\n' > mast.conf
git add mast.conf
commit_as Ranger "2026-12-03 08:25" "Fix the typo"
```

## Checks

```python
REPO = "~/mast"
expect(
    "One commit replaces the last three",
    lambda: [c["message"] for c in commits(REPO, "main")],
    ["Add the gale limit", "Add the night schedule", "Add the mast settings"],
    "Reset softly to before your first try, then commit once.",
)
expect("mast.conf has the final limit", lambda: show(REPO, "main", "mast.conf"), "height=30\ngale=75\n", "Keep the changes. Start over if they're gone.")
expect("gale.txt is in the commit", lambda: show(REPO, "main", "gale.txt"), "Lower the mast in a gale.\n", "The reset should keep every change staged.")
expect("The schedule is still there", lambda: show(REPO, "main", "schedule.txt"), "night=22:00-06:00\n")
expect("Nothing is left uncommitted", lambda: status(REPO), [], "Commit everything the reset put back.")
```

## Solution

```bash
cd mast
git --no-pager log --oneline
git reset --soft HEAD~3
git status
git commit -m "Add the gale limit"
git --no-pager log --oneline
```

## Restored

The history says one thing about the gale: there's a limit now, and it's 75.
