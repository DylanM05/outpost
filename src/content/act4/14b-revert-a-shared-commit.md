---
id: revert-a-shared-commit
kind: terminal
title: Revert a shared commit
system: Repair practice
symbol: controller
scene: repo
repo: ~/relay
skills: undoing, remotes
---

## Briefing

This morning Pell pushed a commit called `Lower heartbeat timeout to 1 second` to the archive. It was a mistake: stations now give up on each other far too soon. Since then, Mara has pushed `Add antenna heating schedule` on top of it, and her commit is good.

Other stations have already pulled both commits, so you can't take the bad one out of the history. You can add a new commit that undoes it.

## Objective

In `~/relay`:

1. Find the commit `Lower heartbeat timeout to 1 second`.
2. Undo it with `git revert`, which makes a new commit on `main`. Keep `revert` in its message, as Git writes it.
3. Push `main` to the archive.

## Concept

`git reset` takes commits off a branch. That's fine for commits only you have. Once a commit is shared, other people's copies still have it, and your history no longer matches theirs.

`git revert` is the safe way to undo a shared commit. It works out the opposite of what that commit did, and commits it on top:

```bash
git log --oneline
git revert HASH
git push
```

Replace `HASH` with the hash of the commit to undo. Git opens `nano` with a message already written, such as `Revert "Lower heartbeat timeout to 1 second"`. Save and exit to keep it, or add `--no-edit` to skip that step.

- The bad commit stays in the history, followed by the commit that undoes it.
- Commits made after the bad one keep their changes.
- Everyone else gets the fix with an ordinary `git pull`.

`git revert` undoes one commit, not everything since it. If a later commit changed the same lines, you may get a conflict, which you resolve like any other. Then `git add` the file and run `git revert --continue`.

## Hints

1. Run `git log --oneline` in `~/relay`. The commit you need isn't the newest one.
2. Give `git revert` the hash of the bad commit itself, not the one before it.
3. Run `git revert --no-edit HASH` with that hash, then `git push`.

## Root setup

```bash
mkdir -p /srv/archive
chown ranger:ranger /srv/archive
```

## Setup

```bash
player_git
mkdir relay
cd relay
git init -q
printf 'TIMEOUT=30\n' > heartbeat.conf
git add heartbeat.conf
commit_as "Ines Varga" "2026-11-18 08:00" "Add heartbeat timeout"
printf 'TIMEOUT=1\n' > heartbeat.conf
git add heartbeat.conf
commit_as "Pell Hansen" "2026-11-18 09:00" "Lower heartbeat timeout to 1 second"
printf 'HEAT_AT=-15\n' > heater.conf
git add heater.conf
commit_as "Mara Okafor" "2026-11-18 10:00" "Add antenna heating schedule"
cd
git clone -q --bare relay /srv/archive/relay.git
rm -rf relay
git clone -q /srv/archive/relay.git
```

## Checks

```python
ARCHIVE = "/srv/archive/relay.git"
all_commits = lambda: commits(ARCHIVE, "main")
bad = [c["hash"] for c in all_commits() if c["message"] == "Lower heartbeat timeout to 1 second"]
mara = [c["hash"] for c in all_commits() if c["message"] == "Add antenna heating schedule"]

expect(
    "heartbeat.conf is back to TIMEOUT=30 in the archive",
    lambda: show(ARCHIVE, "main", "heartbeat.conf"),
    "TIMEOUT=30\n",
)
expect(
    "Mara's heater.conf is still intact in the archive",
    lambda: show(ARCHIVE, "main", "heater.conf"),
    "HEAT_AT=-15\n",
)
check(
    "The archive keeps every commit it had",
    lambda: bool(bad) and bool(mara) and len(all_commits()) >= 4,
    "Use git revert to add a new commit instead of resetting history.",
)
check(
    "A revert commit was pushed to the archive",
    lambda: rev("~/relay", "main") == rev(ARCHIVE, "main") and "revert" in (latest(ARCHIVE, "main")["message"] or "").lower(),
    "Run git revert <hash> and git push.",
)
```

## Hidden checks

```python
expect("Working tree is clean", lambda: status("~/relay"), [])
check("git revert was used", lambda: len(git_calls("revert")) >= 1)
```

## Solution

```bash
cd relay
git --no-pager log --oneline
git revert --no-edit $(git log --grep="Lower heartbeat timeout" --format=%H -1)
git push
```

## Restored

The timeout is back to 30 seconds, and Mara's heating schedule is still there. Every station gets the fix with its next pull.
