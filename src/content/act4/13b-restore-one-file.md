---
id: restore-one-file
kind: terminal
title: Restore one file
system: Repair practice
symbol: controller
scene: repo
repo: ~/relay
skills: git-history, undoing, commits
---

## Briefing

The ridge relay in `~/relay` lost its frequency. Somebody's commit emptied it out of `relay.conf`, and two good commits have landed since. That same bad commit also raised the antenna gain in `antenna.conf`, which the crew wants to keep.

So you can't throw the commit away, and you can't wind the branch back. You'll put back **one file** as it was just before the damage, commit the repair on top, and tag it.

## Objective

In `~/relay`, on `main`:

1. Use `git log --stat` to find the commit that changed `relay.conf`.
2. Restore only `relay.conf` from that commit's parent, and commit the repair. Leave `antenna.conf` and `schedule.txt` as they are now.
3. Tag your repair commit with an annotated tag `v1.0.1`.

## Concept

`git log --stat` lists the files each commit touched, with a count of changed lines:

```text
commit 4e1f0c2...
    Tidy the relay settings

 antenna.conf | 2 +-
 relay.conf   | 1 -
```

Once you know the commit, `HASH~1` names its parent: the last version before the damage. `git restore --source HASH~1 relay.conf` puts just that file back in your working folder. Every other file stays as it is, so the later commits keep their work. Check with `git diff` before you stage it.

When everything in a shared commit was wrong, `git revert HASH` is the usual answer: it makes a new commit that undoes the whole of that one. Here only part of the commit was bad.

An annotated tag records a name, who made it and why: `git tag -a v1.0.1 -m "Restore the relay frequency"`. With no commit given it tags `HEAD`. `git show v1.0.1` prints the tag and the commit it points at. You'll tag a real release the same way when you ship.

## Hints

1. Run `git --no-pager log --stat`. The commit that touched `relay.conf` is `Tidy the relay settings`.
2. Run `git restore --source HASH~1 relay.conf`, replacing `HASH` with that commit's hash. Don't restore `antenna.conf`: the gain change in that commit is wanted.
3. `git add relay.conf`, `git commit -m "Restore the relay frequency"`, then `git tag -a v1.0.1 -m "Restore the relay frequency"`.

## Setup

```bash
player_git
mkdir relay
cd relay
git init -q
printf 'callsign=KR-RELAY\nfrequency=147.360\nmode=fm\n' > relay.conf
printf 'gain=6\n' > antenna.conf
git add .
commit_as "Ines Varga" "2026-11-20 09:00" "Add the relay settings"
printf 'gain=9\n' > antenna.conf
printf 'callsign=KR-RELAY\nmode=fm\n' > relay.conf
git add .
commit_as "Pell Hansen" "2026-11-24 16:10" "Tidy the relay settings"
printf 'night=22:00-06:00\n' > schedule.txt
git add schedule.txt
commit_as "Mara Okafor" "2026-11-26 10:30" "Add the night schedule"
printf 'gain=9\ntilt=4\n' > antenna.conf
git add antenna.conf
commit_as "Tomas Reid" "2026-11-28 14:45" "Tilt the antenna"
```

## Checks

```python
REPO = "~/relay"
EARLIER = ["Tilt the antenna", "Add the night schedule", "Tidy the relay settings", "Add the relay settings"]

expect("The repository is on main", lambda: branch(REPO), "main", "Run git switch main.")
check(
    "You searched the history with git log --stat",
    lambda: any("--stat" in args.split() for args in git_calls("log")),
    "Run git log --stat to see which files each commit touched.",
)
expect(
    "relay.conf has its frequency back",
    lambda: show(REPO, "main", "relay.conf"),
    "callsign=KR-RELAY\nfrequency=147.360\nmode=fm\n",
    "Restore relay.conf from the parent of the commit that changed it: git restore --source HASH~1 relay.conf.",
)
expect(
    "antenna.conf keeps the later gain and tilt",
    lambda: show(REPO, "main", "antenna.conf"),
    "gain=9\ntilt=4\n",
    "Restore only relay.conf. If antenna.conf changed, run git restore --source HEAD antenna.conf.",
)
expect("schedule.txt is still there", lambda: show(REPO, "main", "schedule.txt"), "night=22:00-06:00\n")
expect(
    "Your repair is one new commit on top of the existing history",
    lambda: [c["message"] for c in commits(REPO, "main")][1:],
    EARLIER,
    "Commit the repair on top. Don't reset, amend or revert the earlier commits.",
)
expect(
    "The repair commit changes only relay.conf",
    lambda: git("diff --name-only main~1 main", REPO),
    "relay.conf",
)
expect(
    "v1.0.1 is an annotated tag",
    lambda: git("cat-file -t refs/tags/v1.0.1", REPO),
    "tag",
    'Make it annotated: git tag -a v1.0.1 -m "Restore the relay frequency". Delete a wrong one with git tag -d v1.0.1.',
)
check(
    "v1.0.1 points at your repair commit",
    lambda: rev(REPO, "v1.0.1") is not None and rev(REPO, "v1.0.1") == rev(REPO, "main"),
    "Commit the repair first, then tag. To move the tag, run git tag -d v1.0.1 and tag again.",
)
expect("Working tree is clean", lambda: status(REPO), [], "Stage relay.conf and commit it.")
```

## Solution

```bash
cd relay
git --no-pager log --stat
git restore --source "$(git log --format=%H -1 --grep='Tidy the relay settings')~1" relay.conf
git add relay.conf
git commit -m "Restore the relay frequency"
git tag -a v1.0.1 -m "Restore the relay frequency"
```

## Restored

The ridge relay is back on 147.360. Pell's antenna gain and the later schedule and tilt are untouched, and `v1.0.1` marks the repair so anyone can find it again.

## Explain

Why restore `relay.conf` from `HASH~1` instead of running `git revert HASH` on the commit that emptied it?

Model answer: A revert undoes everything that commit changed, and the same commit also raised the antenna gain the crew wants to keep. Restoring one file from the commit's parent brings back only the frequency, and the repair lands as a new commit on top.

1. `git revert` would delete the two commits that came after the damage.
   Why not: A revert adds a new commit on top. The later commits stay in the history.
2. `HASH` itself still has the frequency, so either command gives the same file.
   Why not: `HASH` is the commit that removed the frequency. Its parent, `HASH~1`, is the last version that has it.
3. (correct) A revert would also try to put the antenna gain back to `6`.
4. `git restore` edits the old commit so the frequency was never lost.
   Why not: `restore` only changes the file in your working folder. The bad commit stays in the history, and your repair is a new commit.
