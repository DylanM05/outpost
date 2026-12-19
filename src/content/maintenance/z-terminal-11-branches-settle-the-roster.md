---
id: review-terminal-branches-settle-the-roster
kind: terminal
title: Settle the roster
system: Branch upkeep
symbol: controller
scene: repo
repo: ~/roster
skills: branches
reviewSkill: branches
prerequisite: resolve-a-merge-conflict
---

## Briefing

On `main`, Mara made herself shift lead and put Ines on night watch. On `night-shift`, Tomas made himself lead and added a relief rota. The crew has voted:

- Tomas leads.
- Ines keeps the night watch.
- Mara takes the relief shift, as Tomas's branch has it.

## Objective

In `~/roster`, merge `night-shift` into `main` so `roster.txt` reads exactly:

```text
lead=Tomas
night=Ines
relief=Mara
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. The merge stops on `roster.txt`. `git status` shows where you are.
2. Take lines from both sides of the conflict, and delete all three marker lines.
3. Write the three lines to `roster.txt`, then `git add roster.txt` and `git commit --no-edit`.

## Setup

```bash
player_git
mkdir roster
cd roster
git init -q
printf 'lead=Ines\nnight=Pell\n' > roster.txt
git add roster.txt
commit_as "Ines Varga" "2026-12-01 09:00" "Start the roster"
git switch -q -c night-shift
printf 'lead=Tomas\nnight=Pell\nrelief=Mara\n' > roster.txt
git add roster.txt
commit_as "Tomas Reid" "2026-12-02 18:00" "Lead the night shift and add relief"
git switch -q main
printf 'lead=Mara\nnight=Ines\n' > roster.txt
git add roster.txt
commit_as "Mara Okafor" "2026-12-03 08:30" "Lead the day and move Ines to nights"
```

## Checks

```python
REPO = "~/roster"
expect("The repository is on main", lambda: branch(REPO), "main", "Stay on main and merge night-shift into it.")
check(
    "main has a merge commit joining night-shift",
    lambda: len(latest(REPO, "main")["parents"]) == 2 and rev(REPO, "night-shift") in latest(REPO, "main")["parents"],
    "Merge night-shift, resolve roster.txt, stage it, and commit.",
)
expect(
    "roster.txt has the crew's decision",
    lambda: show(REPO, "main", "roster.txt"),
    "lead=Tomas\nnight=Ines\nrelief=Mara\n",
    "Keep Tomas as lead, Ines on nights, and the relief line. Remove every marker.",
)
expect("Working tree is clean and the merge is finished", lambda: status(REPO), [], "Stage roster.txt and finish the commit.")
```

## Solution

```bash
cd roster
git merge night-shift
printf 'lead=Tomas\nnight=Ines\nrelief=Mara\n' > roster.txt
git add roster.txt
git commit --no-edit
```

## Restored

Tomas leads, Ines watches the night, and Mara has relief. Both branches' work is in the merge, and the vote is on record.
