---
id: answer-the-review
kind: terminal
title: Answer the review
system: Logscan's repository
symbol: equipment
scene: repo
repo: ~/logscan
skills: branches, remotes
---

## Briefing

Ines has read `total-line`. She likes it, but she isn't ready to put it on `main`. She's left her comments in the archive, in `/srv/archive/reviews/total-line.txt`.

This is normal. Most changes get a few comments before they go in, and a comment is about the code, not about you.

## Objective

1. Read the review.
2. In `~/logscan`, on the branch `total-line`, make both changes it asks for.
3. Commit them in one or more **new** commits, and push the branch to the archive again.

Leave `main` alone, and keep the commit Ines has already read.

## Concept

A review comment asks for a change to a branch you've already pushed. You don't need a new branch. Go back to the same one, make the change, and push again:

```bash
git switch total-line
nano logscan.py
git add logscan.py
git commit -m "Warn about an empty log"
git push
```

The branch already has an upstream, so a plain `git push` is enough. The archive's `total-line` moves on to your new commit.

On a code hosting site, that's all it takes to update an open **pull request**. The pull request follows the branch, so your new commit shows up on its page, and you don't open a second one. It's polite to reply to each comment and say what you did.

Add new commits rather than replacing the old one with `git commit --amend`. The reviewer can then look at just what changed since last time. A plain `git push` would also refuse an amended commit, because the archive still has the old one.

Do what each comment asks and no more. If you disagree with one, or don't understand it, ask before you change anything.

To send a message to standard error from Python, use `print(message, file=sys.stderr)`, as `logscan.py` does for a missing file. To try an empty log, run it on `/dev/null`, a special file that's always empty:

```bash
python3 logscan.py /dev/null
```

## Hints

1. Start with `cat /srv/archive/reviews/total-line.txt`. There are two numbered comments, one for each file.
2. In `logscan.py`, add an `if` straight after the line that prints the total. It should run when `sum(counts.values())` is `0`. In `README.md`, change the end of the first sentence.
3. Under the total, add `if sum(counts.values()) == 0:` and, indented below it, `print("logscan: no lines to count", file=sys.stderr)`. Then `git add logscan.py README.md`, commit, and `git push`.

## Root setup

```bash
mkdir -p /srv/archive
chown ranger:ranger /srv/archive
```

## Setup

```bash
player_git
mkdir logscan
cat > logscan/logscan.py <<'EOF'
#!/usr/bin/env python3
# logscan: summarizes a relay log.
import argparse
import sys

parser = argparse.ArgumentParser(description="Summarize a relay log.")
parser.add_argument("logfile", nargs="?", help="the log to read (default: standard input)")
parser.add_argument("--level", help="print only the lines at this level")
args = parser.parse_args()

counts = {"INFO": 0, "WARN": 0, "FAULT": 0}
try:
    lines = sys.stdin if args.logfile is None else open(args.logfile)
except FileNotFoundError:
    print(f"logscan: no such file: {args.logfile}", file=sys.stderr)
    sys.exit(2)
for line in lines:
    level = line.split()[2]
    if args.level is None:
        counts[level] += 1
    elif level == args.level:
        print(line, end="")
if args.level is None:
    for level, count in counts.items():
        print(level, count)
    if counts["FAULT"] > 0:
        sys.exit(1)
EOF
chmod +x logscan/logscan.py
cat > logscan/README.md <<'EOF'
# logscan

Summarizes a relay log: how many lines there are at each level.

    logscan relay.log
    grep KR-RELAY-4 relay.log | logscan
    logscan --level FAULT relay.log
EOF
python3 - <<'EOF'
messages = {"INFO": "heartbeat ok", "WARN": "signal weak", "FAULT": "antenna current out of range"}
lines = []
for i in range(600):
    relay = f"KR-RELAY-{1 + (i * 7) % 6}"
    level = "FAULT" if i % 37 == 5 else "WARN" if i % 9 == 4 else "INFO"
    minute = 360 + i * 2
    lines.append(f"{minute // 60 % 24:02d}:{minute % 60:02d} {relay} {level} {messages[level]}")
open("logscan/sample.log", "w").write("\n".join(lines) + "\n")
EOF
python3 -m py_compile logscan/logscan.py
git init -q --bare /srv/archive/logscan.git
cd logscan
git init -q
printf '__pycache__/\n*.log\n' > .gitignore
git add .
commit_as Ranger "2026-11-17 13:00" "Add logscan"
git remote add origin /srv/archive/logscan.git
git switch -q -c total-line
sed -i 's/^        print(level, count)$/        print(level, count)\n    print("TOTAL", sum(counts.values()))/' logscan.py
git add logscan.py
commit_as Ranger "2026-11-17 14:00" "Print a total line"
git push -q -u origin main total-line
mkdir -p /srv/archive/reviews
cat > /srv/archive/reviews/total-line.txt <<'EOF'
Review of total-line, by Ines Varga

The total is right, and it's in the right place. Two changes, please,
before it goes on main:

1. logscan.py
   An empty log prints TOTAL 0, which looks like a quiet night. It really
   means the relay stopped writing. When the total is 0, print this line to
   standard error as well:

       logscan: no lines to count

   Keep TOTAL 0 on standard output, and leave the exit code alone.

2. README.md
   The first sentence doesn't mention the total. End it with
   "at each level, and in total."
EOF
```

## Checks

```python
ARCHIVE = "/srv/archive/logscan.git"
LOG = "07:00 KR-A INFO ok\n07:02 KR-B WARN weak\n07:04 KR-C FAULT lost\n07:06 KR-A INFO ok\n"
# Runs logscan.py on several logs in one process, because starting Python is slow here.
RUNNER = """
import contextlib, io, json, runpy, sys, traceback
found = []
for log, options in json.load(sys.stdin):
    with open("/tmp/check.log", "w") as file:
        file.write(log)
    sys.argv = ["logscan.py", *options, "/tmp/check.log"]
    out, err, code = io.StringIO(), io.StringIO(), 0
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            runpy.run_path("/tmp/check-logscan.py", run_name="__main__")
        except SystemExit as stop:
            code = stop.code if isinstance(stop.code, int) else int(stop.code is not None)
        except Exception:
            traceback.print_exc()
            code = 1
    found.append([out.getvalue(), err.getvalue(), code])
print(json.dumps(found))
"""
with open("/tmp/check-logscan.py", "w") as file:
    file.write(show(ARCHIVE, "total-line", "logscan.py") or "")
CASES = [["", []], [LOG, []], [LOG, ["--level", "FAULT"]]]
runs = run("python3 -c " + shlex.quote(RUNNER), "/tmp", input=json.dumps(CASES), timeout=20)
empty, ordinary, level = json.loads(runs.out) if runs.code == 0 else [["", runs.err, runs.code]] * 3

messages = lambda ref: [c["message"] for c in commits(ARCHIVE, ref)]
expect(
    "An empty log gets the warning on standard error",
    empty[1],
    "logscan: no lines to count\n",
    "Comment 1: print it with file=sys.stderr when the total is 0. Then commit and push.",
)
expect("An empty log still prints its counts and TOTAL 0", empty[0], "INFO 0\nWARN 0\nFAULT 0\nTOTAL 0\n")
check(
    "The README mentions the total",
    lambda: "at each level, and in total" in " ".join((show(ARCHIVE, "total-line", "README.md") or "").split()),
    "Comment 2: change the end of the first sentence in README.md. Then commit and push.",
)
check(
    "Your change is a new commit, on top of the one Ines read",
    lambda: messages("total-line")[-2:] == ["Print a total line", "Add logscan"] and len(messages("total-line")) > 2,
    "Make a new commit on total-line. Start over if you replaced the old one.",
)
expect("The archive's main hasn't changed", lambda: messages("main"), ["Add logscan"], "Work on total-line, not main. Start over to try again.")
check(
    "Your total-line and the archive's match",
    lambda: rev("~/logscan", "total-line") == rev(ARCHIVE, "total-line"),
    "Run git push on total-line.",
)
```

## Hidden checks

```python
expect(
    "A log with lines in it gives no warning",
    ordinary,
    ["INFO 2\nWARN 1\nFAULT 1\nTOTAL 4\n", "", 1],
    "Only warn when the total is 0, and keep the counts and exit code as they were.",
)
expect("An empty log still exits with 0", empty[2], 0, "The review asks you to leave the exit code alone.")
expect("--level still prints only the matching lines", level[0], "07:04 KR-C FAULT lost\n")
```

## Solution

```bash
cat /srv/archive/reviews/total-line.txt
cd logscan
git switch total-line
# Players edit with nano; sed makes the same changes.
sed -i 's/^    print("TOTAL", sum(counts.values()))$/    print("TOTAL", sum(counts.values()))\n    if sum(counts.values()) == 0:\n        print("logscan: no lines to count", file=sys.stderr)/' logscan.py
sed -i 's/at each level\.$/at each level, and in total./' README.md
python3 logscan.py /dev/null
git --no-pager diff
git add logscan.py README.md
git commit -m "Act on the review"
git push
```

## Restored

Ines looks at the new commit and sees both comments answered, with nothing else changed. A silent relay won't pass for a quiet night any more.
