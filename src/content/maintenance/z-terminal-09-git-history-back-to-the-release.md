---
id: review-terminal-git-history-back-to-the-release
kind: terminal
title: Roll the pump back to v1.2
system: History upkeep
symbol: controller
scene: repo
repo: ~/pump
skills: git-history
reviewSkill: git-history
prerequisite: restore-one-file
---

## Briefing

The water pump in `~/pump` ran fine at release `v1.2`. Since then two people have tuned `pump.conf`, and now it stalls every night. The schedule changes since `v1.2` are good, though.

## Objective

In `~/pump`, on `main`, put `pump.conf` back exactly as it was in `v1.2`, keep every other file as it is now, and commit the repair on top.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. A tag names a commit, so you can use `v1.2` anywhere Git expects a commit hash.
2. Restore one file from that commit, check it with `git diff`, then stage and commit it.
3. `git restore --source v1.2 pump.conf`, then `git add pump.conf` and `git commit -m "Roll the pump back to v1.2"`.

## Setup

```bash
player_git
mkdir pump
cd pump
git init -q
printf 'flow=12\ninterval=30\n' > pump.conf
printf 'run=06:00\n' > schedule.txt
git add .
commit_as "Ines Varga" "2026-11-20 09:00" "Set up the pump"
printf 'flow=14\ninterval=30\nstall_guard=on\n' > pump.conf
git add pump.conf
commit_as "Ines Varga" "2026-11-24 10:00" "Add the stall guard"
as_crew "Ines Varga" "2026-11-24 10:05" git tag -a v1.2 -m "Release 1.2"
printf 'flow=18\ninterval=30\nstall_guard=on\n' > pump.conf
git add pump.conf
commit_as "Pell Hansen" "2026-12-01 15:20" "Push more water"
printf 'run=06:00\nrun=18:00\n' > schedule.txt
git add schedule.txt
commit_as "Mara Okafor" "2026-12-02 08:45" "Add an evening run"
printf 'flow=18\ninterval=20\n' > pump.conf
git add pump.conf
commit_as "Tomas Reid" "2026-12-04 13:30" "Shorten the interval"
```

## Checks

```python
REPO = "~/pump"
expect("The repository is on main", lambda: branch(REPO), "main", "Run git switch main.")
expect(
    "pump.conf matches v1.2",
    lambda: show(REPO, "main", "pump.conf"),
    "flow=14\ninterval=30\nstall_guard=on\n",
    "Restore pump.conf from the v1.2 tag, then commit.",
)
expect("schedule.txt keeps the evening run", lambda: show(REPO, "main", "schedule.txt"), "run=06:00\nrun=18:00\n", "Restore only pump.conf.")
expect(
    "Your repair is one new commit on top",
    lambda: [c["message"] for c in commits(REPO, "main")][1:],
    ["Shorten the interval", "Add an evening run", "Push more water", "Add the stall guard", "Set up the pump"],
    "Commit on top. Don't reset back to the tag.",
)
expect("Working tree is clean", lambda: status(REPO), [], "Stage pump.conf and commit it.")
```

## Solution

```bash
cd pump
git --no-pager log --oneline
git restore --source v1.2 pump.conf
git --no-pager diff
git add pump.conf
git commit -m "Roll the pump back to v1.2"
```

## Restored

The pump runs the `v1.2` settings again, the stall guard is back, and the evening run stays on the schedule.
