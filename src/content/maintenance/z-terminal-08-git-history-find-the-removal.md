---
id: review-terminal-git-history-find-the-removal
kind: terminal
title: Find who dropped the backup
system: History upkeep
symbol: controller
scene: repo
repo: ~/beacon
skills: git-history
reviewSkill: git-history
prerequisite: restore-one-file
---

## Briefing

The beacon in `~/beacon` used to have a backup frequency in `beacon.conf`. Now it doesn't, and none of the commit messages mention it. Before anyone puts it back, the crew wants to know which change removed it.

## Objective

Find the commit in `~/beacon` that removed the `backup=` line from `beacon.conf`, and report its hash. A short hash is fine. Don't change the repository.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Messages can mislead. Ask `git log` which files each commit touched, and look only at the commits that changed `beacon.conf`.
2. Open a candidate commit to see the lines it removed: removed lines start with `-`.
3. `git --no-pager log --oneline --stat`, then `git show HASH` for each commit that touched `beacon.conf`. `Tidy the config` removed it.

## Setup

```bash
player_git
mkdir beacon
cd beacon
git init -q
printf 'callsign=KR-BEACON\nmain=147.330\nbackup=146.520\npower=40\n' > beacon.conf
printf 'gain=6\n' > antenna.conf
git add .
commit_as "Ines Varga" "2026-12-01 09:00" "Set up the beacon"
printf 'callsign=KR-BEACON\nmain=147.330\nbackup=146.520\npower=60\n' > beacon.conf
git add beacon.conf
commit_as "Mara Okafor" "2026-12-02 14:00" "Raise the power for winter"
printf 'gain=9\n' > antenna.conf
git add antenna.conf
commit_as "Pell Hansen" "2026-12-03 10:15" "Retune the backup antenna"
printf 'callsign=KR-BEACON\nmain=147.330\npower=60\n' > beacon.conf
git add beacon.conf
commit_as "Tomas Reid" "2026-12-04 16:40" "Tidy the config"
printf 'callsign=KR-BEACON\nmain=147.330\npower=60\nmode=fm\n' > beacon.conf
git add beacon.conf
commit_as "Mara Okafor" "2026-12-06 11:05" "Set the mode"
```

## Report

What is the hash of the commit that removed the backup frequency?

```text
7b5b41a
```

## Checks

```python
REPO = "~/beacon"
TIDY = git("log --format=%H -1 --grep='Tidy the config'", REPO)
expect(
    "You reported the commit that removed backup=",
    answer().lower(),
    TIDY,
    "Look at what each commit that touched beacon.conf actually removed.",
    accept=lambda got: len(got) >= 7 and TIDY.startswith(got),
    reveal=False,
)
expect("The history is unchanged", lambda: latest(REPO, "main")["message"], "Set the mode", "Only read the history: don't commit, reset or revert.")
expect("Working tree is clean", lambda: status(REPO), [], "Only read the history: don't change any files.")
```

## Solution

```bash
cd beacon
git --no-pager log --oneline --stat
git --no-pager show HEAD~1
```

## Restored

Tomas's tidy-up took the backup with it. He'd thought the backup antenna retune made it obsolete. It didn't, and the crew knows exactly which change to look at.
