---
id: review-terminal-undoing-drop-the-staged-mistake
kind: terminal
title: Drop the staged mistake
system: Undo upkeep
symbol: controller
scene: repo
repo: ~/valves
skills: undoing
reviewSkill: undoing
prerequisite: undo-the-last-commit
---

## Briefing

You staged two changes, then saw that the one to `valve.conf` would leave the valve open all night. The other one is fine.

## Objective

In `~/valves`, put `valve.conf` back exactly as it is in the last commit, both in the staging area and in your folder. Keep the change to `crew.txt` staged. Don't make a commit.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. The mistake is in two places: the staging area and the file. `git status` shows both.
2. `git restore --staged` changes only the staging area. Plain `git restore` changes the file, using the staged version.
3. Unstage it first with `git restore --staged valve.conf`, then discard the change with `git restore valve.conf`.

## Setup

```bash
player_git
mkdir valves
cd valves
git init -q
printf 'night=closed\nday=open\n' > valve.conf
printf 'lead=Ines\n' > crew.txt
git add .
commit_as "Ines Varga" "2026-12-01 09:00" "Add the valve settings"
printf 'night=open\nday=open\n' > valve.conf
printf 'lead=Ines\nrelief=Tomas\n' > crew.txt
git add .
```

## Checks

```python
REPO = "~/valves"
expect("valve.conf is back in your folder", lambda: read(REPO + "/valve.conf"), "night=closed\nday=open\n", "After unstaging it, discard the change to the file too.")
expect("valve.conf is back in the staging area", lambda: show(REPO, "", "valve.conf"), "night=closed\nday=open\n", "Take the change out with git restore --staged valve.conf.")
expect("Only crew.txt is staged", lambda: status(REPO), ["M  crew.txt"], "Leave the crew.txt change staged. Start over if it's gone.")
check("The crew.txt change is still whole", lambda: show(REPO, "", "crew.txt") == "lead=Ines\nrelief=Tomas\n", "Start over to get the change back.")
expect("There's no new commit", lambda: [c["message"] for c in commits(REPO)], ["Add the valve settings"], "Don't commit yet. Start over to try again.")
```

## Solution

```bash
cd valves
git diff --staged
git restore --staged valve.conf
git restore valve.conf
git status
```

## Restored

The valve closes at dusk as it always has, and Tomas's name is ready for the next commit.
