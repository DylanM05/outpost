---
id: review-terminal-git-history-bring-back-a-file
kind: terminal
title: Bring back the frequency list
system: History upkeep
symbol: controller
scene: repo
repo: ~/ledger
skills: git-history
reviewSkill: git-history
prerequisite: restore-one-file
---

## Briefing

Somebody's clean-up in `~/ledger` deleted `frequencies.txt`, and the crew needs it back. Two commits have landed since, and they must stay.

## Objective

In `~/ledger`, on `main`, bring back `frequencies.txt` exactly as it was just before it was deleted, and commit it on top. Don't change any other file.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Ask `git log` to list the files each commit touched, and find the commit that deleted `frequencies.txt`.
2. The last version of the file lives in the parent of that commit, `HASH~1`.
3. `git restore --source HASH~1 frequencies.txt`, then `git add frequencies.txt` and `git commit -m "Bring back the frequency list"`.

## Setup

```bash
player_git
mkdir ledger
cd ledger
git init -q
printf 'ridge=147.360\nvalley=146.520\nshore=145.880\n' > frequencies.txt
printf 'lead=Ines\n' > roster.txt
git add .
commit_as "Ines Varga" "2026-12-01 09:00" "Start the ledger"
git rm -q frequencies.txt
printf 'lead=Ines\nnight=Pell\n' > roster.txt
git add roster.txt
commit_as "Pell Hansen" "2026-12-03 17:20" "Clean up old files"
printf 'Fuel check every Monday.\n' > notes.txt
git add notes.txt
commit_as "Mara Okafor" "2026-12-05 08:10" "Add the fuel note"
printf 'lead=Ines\nnight=Pell\nrelief=Tomas\n' > roster.txt
git add roster.txt
commit_as "Tomas Reid" "2026-12-07 12:30" "Add the relief shift"
```

## Checks

```python
REPO = "~/ledger"
expect("The repository is on main", lambda: branch(REPO), "main", "Run git switch main.")
expect(
    "frequencies.txt is back as it was",
    lambda: show(REPO, "main", "frequencies.txt"),
    "ridge=147.360\nvalley=146.520\nshore=145.880\n",
    "Restore it from the parent of the commit that deleted it, then commit.",
)
expect(
    "Your repair is one new commit on top",
    lambda: [c["message"] for c in commits(REPO, "main")][1:],
    ["Add the relief shift", "Add the fuel note", "Clean up old files", "Start the ledger"],
    "Commit on top of the existing history. Don't reset or revert.",
)
expect(
    "The new commit adds only frequencies.txt",
    lambda: git("diff --name-only main~1 main", REPO),
    "frequencies.txt",
    "Bring back only frequencies.txt. roster.txt keeps the relief shift.",
)
expect("Working tree is clean", lambda: status(REPO), [], "Stage frequencies.txt and commit it.")
```

## Solution

```bash
cd ledger
git --no-pager log --stat
git restore --source "$(git log --format=%H -1 --grep='Clean up old files')~1" frequencies.txt
git add frequencies.txt
git commit -m "Bring back the frequency list"
```

## Restored

The frequency list is back, and the roster still has its relief shift. The ledger's history shows both the deletion and the repair.
