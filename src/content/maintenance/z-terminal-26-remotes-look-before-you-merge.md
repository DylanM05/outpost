---
id: review-terminal-remotes-look-before-you-merge
kind: terminal
title: Look before you merge
system: Remote upkeep
symbol: controller
scene: console
skills: remotes
reviewSkill: remotes
prerequisite: share-a-branch
---

## Briefing

Tomas says he pushed a new `gap` to the archive's tide settings. The tide program is running from your files right now, so they mustn't change until the tide turns.

## Objective

In `~/tides`, download the archive's new commits without changing your `main` or any of your files. Then report the value of `gap` in `tides.conf` on the archive's `main`.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. `git pull` would change your files. Which command only downloads?
2. After `git fetch`, the archive's version is `origin/main`. You can look at it without merging it.
3. `git diff main origin/main` shows what the archive changed, and `git show origin/main:tides.conf` prints its whole file.

## Root setup

```bash
mkdir -p /srv/archive
chown ranger:ranger /srv/archive
```

## Setup

```bash
player_git
mkdir tides
cd tides
git init -q
printf 'gap=20\nalarm=on\n' > tides.conf
git add tides.conf
commit_as "Mara Okafor" "2026-12-01 09:00" "Add the tide settings"
printf 'Check the tide board at noon.\n' > notes.txt
git add notes.txt
commit_as "Ines Varga" "2026-12-02 10:00" "Add the noon note"
cd
git clone -q --bare tides /srv/archive/tides.git
rm -rf tides
git clone -q /srv/archive/tides.git
git clone -q /srv/archive/tides.git /tmp/tomas
cd /tmp/tomas
printf 'gap=35\nalarm=on\n' > tides.conf
git add tides.conf
commit_as "Tomas Reid" "2026-12-05 15:00" "Widen the gap"
printf 'Check the tide board at noon.\nBring the lamp.\n' > notes.txt
git add notes.txt
commit_as "Tomas Reid" "2026-12-05 15:20" "Remember the lamp"
git push -q
cd
rm -rf /tmp/tomas
```

## Report

What is `gap` set to on the archive's `main`?

```text
35
```

## Checks

```python
REPO = "~/tides"
ARCHIVE = "/srv/archive/tides.git"
check("You have the archive's new commits", lambda: rev(REPO, "origin/main") == rev(ARCHIVE, "main") and rev(REPO, "origin/main") is not None, "Run git fetch inside ~/tides.")
expect("The gap on the archive's main", lambda: answer().replace(" ", "").replace("gap=", ""), "35", "Look at tides.conf in origin/main, not in your folder.", reveal=False)
expect("Your main hasn't moved", lambda: [c["message"] for c in commits(REPO, "main")], ["Add the noon note", "Add the tide settings"], "Fetch only. Start over to undo the merge.")
check(
    "Your files haven't changed",
    lambda: status(REPO) == [] and branch(REPO) == "main" and read(REPO + "/tides.conf") == "gap=20\nalarm=on\n",
    "Stay on main and leave tides.conf alone.",
)
```

## Solution

```bash
cd tides
git fetch
git --no-pager log --oneline origin/main
git --no-pager diff main origin/main
git show origin/main:tides.conf
```

## Restored

The new gap is 35. The tide program runs on undisturbed, and you know what will change when you merge tonight.
