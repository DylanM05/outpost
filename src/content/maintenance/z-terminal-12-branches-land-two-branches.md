---
id: review-terminal-branches-land-two-branches
kind: terminal
title: Land two finished branches
system: Branch upkeep
symbol: controller
scene: repo
repo: ~/yard
skills: branches
reviewSkill: branches
prerequisite: resolve-a-merge-conflict
---

## Briefing

The supply yard repository, `~/yard`, has three branches besides `main`. `heater` and `lights` are finished and tested. `experiment` is Pell's half-built idea and isn't ready.

## Objective

In `~/yard`, get both `heater` and `lights` into `main`, then delete the branches that are finished. Keep `experiment`, and don't merge it.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Merge each finished branch into `main`, one at a time. The second merge makes a merge commit.
2. Git will list the branches already merged into the current one, and the safe delete refuses any that aren't.
3. On `main`: `git merge heater`, `git merge --no-edit lights`, then `git branch -d heater lights`.

## Setup

```bash
player_git
mkdir yard
cd yard
git init -q
printf 'Supply yard settings.\n' > README.txt
git add README.txt
commit_as "Ines Varga" "2026-12-01 09:00" "Start the yard"
git switch -q -c heater
printf 'heater=on\ntarget=8\n' > heater.conf
git add heater.conf
commit_as "Tomas Reid" "2026-12-02 11:00" "Add the heater settings"
git switch -q main
git switch -q -c lights
printf 'lights=dusk-to-dawn\n' > lights.conf
git add lights.conf
commit_as "Mara Okafor" "2026-12-02 15:30" "Add the lights settings"
git switch -q main
git switch -q -c experiment
printf 'idea: heat the lights?\n' > experiment.txt
git add experiment.txt
commit_as "Pell Hansen" "2026-12-03 20:00" "Sketch an idea"
git switch -q main
```

## Checks

```python
REPO = "~/yard"
expect("The repository is on main", lambda: branch(REPO), "main", "Run git switch main.")
expect(
    "main has the heater and lights settings",
    lambda: [show(REPO, "main", "heater.conf"), show(REPO, "main", "lights.conf")],
    ["heater=on\ntarget=8\n", "lights=dusk-to-dawn\n"],
    "Merge heater and lights into main.",
)
check(
    "Both branches' commits are in main's history",
    lambda: {"Add the heater settings", "Add the lights settings"} <= {c["message"] for c in commits(REPO, "main")},
    "Merge the branches. Don't copy their files across.",
)
expect("experiment isn't merged", lambda: show(REPO, "main", "experiment.txt"), None, "Leave experiment out of main.")
expect("Only main and experiment remain", lambda: branches(REPO), ["experiment", "main"], "Delete heater and lights once they're merged. Keep experiment.")
expect("Working tree is clean", lambda: status(REPO), [], "Finish every merge commit.")
```

## Solution

```bash
cd yard
git merge heater
git merge --no-edit lights
git branch --merged
git branch -d heater lights
git branch
```

## Restored

Heater and lights are live on `main`, their branches are gone, and Pell's experiment waits untouched for another day.
