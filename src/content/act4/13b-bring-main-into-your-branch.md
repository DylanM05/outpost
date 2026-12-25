---
id: bring-main-into-your-branch
kind: terminal
title: Bring main into your branch
system: Merge practice
symbol: controller
scene: repo
repo: ~/stations
skills: branches, remotes
---

## Briefing

Your `ridge-heartbeat` branch gives the ridge its own heartbeat, and Ines is ready to merge it. But the archive's `main` has moved on since you started. Tomas has slowed the line's heartbeat and given the valley a setting of its own, in the same lines of `heartbeat.conf`. Mara has added a script that checks the settings.

The two versions conflict now. It's your branch, so it's your job to sort it out.

## Objective

In `~/stations`, you're on `ridge-heartbeat`:

1. Fetch from the archive, and merge `origin/main` into `ridge-heartbeat`.
2. Resolve the conflict in `heartbeat.conf`. Keep Tomas's `interval=90` and `valley=45`, and your own `ridge=30`, one on each line, in any order, with nothing else in the file.
3. Run `python3 check.py`, which arrives with the merge. It should print `settings ok`.
4. Finish the merge commit, and push `ridge-heartbeat` to the archive.

Don't change the archive's `main`, and don't force the push. Keep the commit you've already pushed.

## Concept

The longer a branch is open, the more `main` can change underneath it. On a code hosting site, the pull request then says it has conflicts and can't be merged. You fix that on your branch, by bringing the new `main` into it:

```bash
git fetch
git merge origin/main
```

`git fetch` updates `origin/main`, your record of the archive's `main`. Then you merge it into the branch you're on. Your local `main` isn't involved, and it can stay out of date for now.

This is the other direction from Ship the feature. There, a finished branch went into `main`. Here, `main` comes into an unfinished branch.

Resolve the conflict as you did in the last mission: edit the file, remove the marker lines, `git add`, then `git commit`. This time `HEAD` is **your branch**, and the lower part, marked `origin/main`, is everyone else's work.

Don't pick a side without reading both. Ask what each change was for. Here, Tomas and you both made changes the line needs, so the answer uses lines from both.

Then test before you commit. Git only knows that you staged the file, not whether the result works.

The merge commit goes on top of the commits you've already pushed, so a plain `git push` works, and the pull request can be merged again.

## Hints

1. Run `git fetch`, then `git merge origin/main`. Git names the file that conflicts, and `git status` shows it again.
2. Open `heartbeat.conf`. Both versions of `interval` are there, and only one is up to date. Remove the old one and the three marker lines, and keep the rest.
3. `heartbeat.conf` should have `interval=90`, `valley=45` and `ridge=30`. Then run `python3 check.py`, `git add heartbeat.conf`, `git commit --no-edit` and `git push`.

## Root setup

```bash
mkdir -p /srv/archive
chown ranger:ranger /srv/archive
```

## Setup

```bash
player_git
mkdir stations
cd stations
git init -q
printf 'callsign=KR-RIDGE\nfrequency=147.360\n' > ridge.conf
printf 'callsign=KR-VALLEY\nfrequency=147.390\n' > valley.conf
printf 'interval=120\n' > heartbeat.conf
git add .
commit_as "Ines Varga" "2026-10-02 09:00" "Add the station settings"
sed -i 's/147.390/147.330/' valley.conf
git add valley.conf
commit_as "Tomas Reid" "2026-10-09 14:20" "Move the valley to 147.330"
sed -i 's/120/60/' heartbeat.conf
git add heartbeat.conf
COMMITTER="Ines Varga" commit_as "Pell Hansen" "2026-10-15 11:40" "Shorten the heartbeat interval"
sed -i 's/147.360/147.330/' ridge.conf
git add ridge.conf
commit_as "Tomas Reid" "2026-10-21 08:15" "Move the ridge to 147.330"
printf 'power=20\n' > beacon.conf
git add beacon.conf
commit_as "Mara Okafor" "2026-11-02 16:05" "Add the beacon settings"
cd
git clone -q --bare stations /srv/archive/stations.git
rm -rf stations
git clone -q /srv/archive/stations.git
cd stations
git switch -q -c ridge-heartbeat
echo 'ridge=30' >> heartbeat.conf
git add heartbeat.conf
commit_as Ranger "2026-11-18 09:30" "Give the ridge its own heartbeat"
git push -q -u origin ridge-heartbeat
cd
git clone -q /srv/archive/stations.git /tmp/valley
cd /tmp/valley
printf 'interval=90\nvalley=45\n' > heartbeat.conf
git add heartbeat.conf
commit_as "Tomas Reid" "2026-11-18 14:00" "Slow the heartbeat, except in the valley"
cat > check.py <<'EOF'
# check.py: checks that every line in the settings is name=value.
import glob

problems = 0
for path in sorted(glob.glob("*.conf")):
    with open(path) as settings:
        for line in settings:
            parts = line.strip().split("=")
            if len(parts) != 2 or "" in parts:
                print(f"{path}: can't read {line.strip()}")
                problems += 1
if problems == 0:
    print("settings ok")
EOF
git add check.py
commit_as "Mara Okafor" "2026-11-18 15:20" "Add a settings check"
git push -q
cd
rm -rf /tmp/valley
```

## Checks

```python
ARCHIVE = "/srv/archive/stations.git"
YOURS = "e1a1204862bf122b6ea5d82ab681e6a21f2ed810"
MAIN = "fa649a0644cfba96af1728d79829f5bea2120b9d"

def has(commit):
    return run(f"git merge-base --is-ancestor {commit} ridge-heartbeat", ARCHIVE).code == 0

check(
    "The archive's ridge-heartbeat has everything on main",
    lambda: has(MAIN),
    "Run git fetch and git merge origin/main on ridge-heartbeat. Finish the merge commit, then push.",
)
expect(
    "heartbeat.conf has all three settings and nothing else",
    lambda: sorted(line.strip() for line in (show(ARCHIVE, "ridge-heartbeat", "heartbeat.conf") or "").splitlines() if line.strip()),
    ["interval=90", "ridge=30", "valley=45"],
    "Keep interval=90, valley=45 and ridge=30, one per line, and remove the marker lines.",
)
check(
    "It still has the commit you'd already pushed",
    lambda: has(YOURS),
    "Merge instead of rebasing or forcing a push. Start over to get your commit back.",
)
expect(
    "The archive's main hasn't changed",
    lambda: rev(ARCHIVE, "main"),
    MAIN,
    "Push only ridge-heartbeat. Start over to put main back.",
    reveal=False,
)
check(
    "Your branch and the archive's match",
    lambda: rev("~/stations", "ridge-heartbeat") == rev(ARCHIVE, "ridge-heartbeat"),
    "Run git push on ridge-heartbeat.",
)
```

## Hidden checks

```python
expect(
    "Every file from both sides is there",
    lambda: tracked(ARCHIVE, "ridge-heartbeat"),
    ["beacon.conf", "check.py", "heartbeat.conf", "ridge.conf", "valley.conf"],
)
expect("No merge is left unfinished", lambda: staged("~/stations") + changed("~/stations"), [])
```

## Solution

```bash
cd stations
git fetch
git merge origin/main
cat > heartbeat.conf <<'EOF'
interval=90
valley=45
ridge=30
EOF
python3 check.py
git add heartbeat.conf
git commit --no-edit
git push
```

## Restored

`ridge-heartbeat` has the latest `main` in it and passes Mara's check. Ines merges it without having to guess what either of you meant.
