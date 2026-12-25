---
id: review-terminal-remotes-finish-pells-branch
kind: terminal
title: Finish Pell's branch
system: Remote upkeep
symbol: controller
scene: repo
repo: ~/watch
skills: remotes
reviewSkill: remotes
prerequisite: share-a-branch
---

## Briefing

Pell started the night watch settings on a branch, pushed it, and went to bed with a cold. One line is missing. You don't have a copy of the repository yet.

## Objective

1. Clone `/srv/archive/watch.git` into `~/watch`.
2. On Pell's branch, `night-watch`, add the line `lamp=on` to the end of `night.conf`. Commit it with the message `Turn on the night lamp`.
3. Push the commit to `night-watch` in the archive.

Leave `main` as it is, both in your copy and in the archive.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. A clone puts you on `main`. List every branch, including the archive's, with `git branch -a`.
2. `git switch night-watch` makes your own copy of the branch from `origin/night-watch`, already set up to push back to it.
3. Add the line with `echo 'lamp=on' >> night.conf`, stage it, commit it, and run `git push`.

## Root setup

```bash
mkdir -p /srv/archive
chown ranger:ranger /srv/archive
```

## Setup

```bash
player_git
mkdir watch
cd watch
git init -q
printf 'start=08:00\nend=20:00\n' > day.conf
git add day.conf
commit_as "Mara Okafor" "2026-12-01 09:00" "Add the day watch"
git switch -q -c night-watch
printf 'start=20:00\nend=08:00\n' > night.conf
git add night.conf
commit_as "Pell Hansen" "2026-12-03 21:00" "Start the night watch"
git switch -q main
cd
git clone -q --bare watch /srv/archive/watch.git
rm -rf watch
```

## Checks

```python
REPO = "~/watch"
ARCHIVE = "/srv/archive/watch.git"
check("~/watch is a clone of the archive's repository", lambda: is_repo(REPO) and (config("remote.origin.url", REPO) or "").rstrip("/") in (ARCHIVE, ARCHIVE[:-4]), "Run git clone /srv/archive/watch.git from your home folder.")
expect(
    "The archive's night-watch has your commit on top of Pell's",
    lambda: [c["message"] for c in commits(ARCHIVE, "night-watch")],
    ["Turn on the night lamp", "Start the night watch", "Add the day watch"],
    "Commit on night-watch, then push it to the archive.",
)
expect("night.conf ends with lamp=on", lambda: show(ARCHIVE, "night-watch", "night.conf"), "start=20:00\nend=08:00\nlamp=on\n", "Add the line at the end, and keep Pell's two lines.")
expect(
    "main is unchanged in both places",
    lambda: [[c["message"] for c in commits(place, "main")] for place in (REPO, ARCHIVE)],
    [["Add the day watch"], ["Add the day watch"]],
    "Work on night-watch, not main. Start over to try again.",
)
```

## Solution

```bash
git clone /srv/archive/watch.git
cd watch
git branch -a
git switch night-watch
echo 'lamp=on' >> night.conf
git add night.conf
git commit -m "Turn on the night lamp"
git push
git status
```

## Restored

Pell wakes to find the branch finished, with the first commit still under Pell's name.
