---
id: review-terminal-remotes-follow-the-moved-archive
kind: terminal
title: Follow the moved archive
system: Remote upkeep
symbol: controller
scene: repo
repo: ~/depot
skills: remotes
reviewSkill: remotes
prerequisite: share-a-branch
---

## Briefing

The archive moved the depot's repository to a new place last night. Your copy still points to the old one, which the archive keeps only as a record.

## Objective

In `~/depot`:

1. Make `origin` point to `/srv/archive/depot.git` instead of `/srv/archive/depot-old.git`.
2. Push your `main`, with its commit `Add the winter stock`, to the new `origin`.

Don't push anything to the old repository.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. `git remote -v` shows where `origin` points now. Change that before you push.
2. You can remove a remote and add it again under the same name, or change its address with `git remote set-url`.
3. `git remote set-url origin /srv/archive/depot.git`, then `git push -u origin main`.

## Root setup

```bash
mkdir -p /srv/archive
chown ranger:ranger /srv/archive
```

## Setup

```bash
player_git
mkdir depot
cd depot
git init -q
printf 'rope=4\ntents=2\n' > stock.txt
git add stock.txt
commit_as "Ines Varga" "2026-12-01 09:00" "Start the stock list"
printf 'rope=4\ntents=3\n' > stock.txt
git add stock.txt
commit_as "Pell Hansen" "2026-12-02 11:00" "Count the third tent"
git clone -q --bare . /srv/archive/depot-old.git
git clone -q --bare . /srv/archive/depot.git
cd
rm -rf depot
git clone -q /srv/archive/depot-old.git depot
cd depot
printf 'rope=4\ntents=3\nstoves=5\n' > stock.txt
git add stock.txt
commit_as Ranger "2026-12-04 08:00" "Add the winter stock"
```

## Checks

```python
NEW = "/srv/archive/depot.git"
OLD = "/srv/archive/depot-old.git"
HISTORY = ["Add the winter stock", "Count the third tent", "Start the stock list"]
check("origin points to the new repository", lambda: (config("remote.origin.url", "~/depot") or "").rstrip("/") == NEW, "Change the address of origin, and check it with git remote -v.")
expect("The new repository has your commit", lambda: [c["message"] for c in commits(NEW, "main")], HISTORY, "Push main to origin.")
expect("The old repository is unchanged", lambda: [c["message"] for c in commits(OLD, "main")], HISTORY[1:], "Change origin before you push. Start over to try again.")
expect("Your main still has the same history", lambda: [c["message"] for c in commits("~/depot", "main")], HISTORY, "Don't add or undo commits. Start over to get them back.")
```

## Solution

```bash
cd depot
git remote -v
git remote set-url origin /srv/archive/depot.git
git push -u origin main
git remote -v
```

## Restored

The winter stock is in the archive's new home. The old repository still shows the list exactly as it was on moving day.
