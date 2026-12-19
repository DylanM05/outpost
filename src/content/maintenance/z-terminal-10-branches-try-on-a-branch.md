---
id: review-terminal-branches-try-on-a-branch
kind: terminal
title: Trial the gain on a branch
system: Branch upkeep
symbol: controller
scene: repo
repo: ~/mast
skills: branches
reviewSkill: branches
prerequisite: resolve-a-merge-conflict
---

## Briefing

Tomas thinks the mast would hear the valley better at `gain=12`, but nobody wants an untested setting on `main`. Record the trial somewhere the crew can try it and throw it away if it doesn't work.

## Objective

In `~/mast`, commit `gain=12` in `antenna.conf` on a new branch named `gain-test`, starting from `main`. Leave `main` exactly as it is, and finish back on `main`.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Create the branch and switch to it before you edit, so the commit lands there.
2. After committing, switch back. `antenna.conf` should show `main`'s value again.
3. `git switch -c gain-test`, `echo gain=12 > antenna.conf`, `git add antenna.conf`, `git commit -m "Trial gain 12"`, then `git switch main`.

## Setup

```bash
player_git
mkdir mast
cd mast
git init -q
printf 'gain=6\n' > antenna.conf
git add antenna.conf
commit_as "Ines Varga" "2026-12-01 09:00" "Add the antenna settings"
printf 'night=22:00-06:00\n' > schedule.txt
git add schedule.txt
commit_as "Mara Okafor" "2026-12-02 10:00" "Add the night schedule"
```

## Checks

```python
REPO = "~/mast"
expect("gain-test has gain=12", lambda: show(REPO, "gain-test", "antenna.conf"), "gain=12\n", "Commit the new gain on a branch named gain-test.")
check(
    "gain-test is one commit ahead of main",
    lambda: rev(REPO, "main") is not None and latest(REPO, "gain-test")["parents"] == [rev(REPO, "main")],
    "Start the branch from main and commit once on it.",
)
expect(
    "main is unchanged",
    lambda: [c["message"] for c in commits(REPO, "main")],
    ["Add the night schedule", "Add the antenna settings"],
    "Commit on gain-test, not main.",
)
expect("You're back on main", lambda: branch(REPO), "main", "Switch back to main.")
expect("Working tree is clean", lambda: status(REPO), [], "Commit on the branch, then switch back.")
```

## Solution

```bash
cd mast
git switch -c gain-test
echo gain=12 > antenna.conf
git add antenna.conf
git commit -m "Trial gain 12"
git switch main
cat antenna.conf
```

## Restored

The trial is waiting on `gain-test`. If the valley comes in clearer, it merges in one command, and if not, the branch goes and `main` never knew.
