---
id: review-terminal-commits-stop-ignoring-the-plans
kind: terminal
title: Stop ignoring the plans
system: Commit upkeep
symbol: controller
scene: repo
repo: ~/field
skills: commits
reviewSkill: commits
prerequisite: keep-secrets-out
---

## Briefing

Two text files never made it into the crew's repository, and Git doesn't mention them. Somebody told Git to ignore too much.

## Objective

In `~/field`, change `.gitignore` so that Git ignores only:

- every file named `scratch.txt`, in any folder
- every file ending in `.log`, in any folder

Then make one commit with the message `Track the field plans`. It must contain the new `.gitignore`, `plan.txt` and `sites/list.txt`, and nothing else. Keep the ignored files where they are.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. `git status` doesn't show the missing files. Read `.gitignore` to see which pattern matches them.
2. `git status --ignored` lists what Git is ignoring now. The name of a file, on a line of its own, matches it in every folder.
3. Replace `*.txt` with `scratch.txt` and keep `*.log`. Run `git add .`, check with `git status`, then commit.

## Setup

```bash
player_git
mkdir -p field/sites
cd field
git init -q
printf '*.txt\n*.log\n' > .gitignore
printf '# Field work\n' > README.md
git add .
commit_as "Mara Okafor" "2026-12-01 09:00" "Start the field work"
printf 'Monday: ridge\nTuesday: shore\n' > plan.txt
printf 'ridge\nshore\n' > sites/list.txt
printf 'half a thought\n' > scratch.txt
printf 'another half\n' > sites/scratch.txt
printf '09:00 radio ok\n' > radio.log
```

## Checks

```python
REPO = "~/field"
expect(
    "One new commit, with the right message",
    lambda: [c["message"] for c in commits(REPO)],
    ["Track the field plans", "Start the field work"],
    "Commit once, on top of the first commit.",
)
expect(
    "It tracks the plans, and none of the ignored files",
    lambda: tracked(REPO),
    [".gitignore", "README.md", "plan.txt", "sites/list.txt"],
    "Fix .gitignore first, then stage the files and check with git status.",
)
expect("Nothing is left over", lambda: status(REPO), [], "Commit .gitignore too, and ignore both scratch.txt files and the log.")
check(
    "The ignored files are still there",
    lambda: all(is_file(f"{REPO}/{path}") for path in ("scratch.txt", "sites/scratch.txt", "radio.log")),
    "Ignore the files. Don't delete them. Start over to get them back.",
)
```

## Hidden checks

```python
def ignored(path):
    return run("git check-ignore -q " + path, REPO).code == 0


check("A scratch.txt or log in a new folder would be ignored", lambda: ignored("camp/scratch.txt") and ignored("camp/night.log"), "Write patterns that match in every folder.")
check("Other new text files wouldn't be", lambda: not ignored("camp/food.txt") and not ignored("scratch-list.txt"), "Ignore scratch.txt by its full name, not every .txt file.")
```

## Solution

```bash
cd field
git status --ignored
# A player edits .gitignore in nano.
printf 'scratch.txt\n*.log\n' > .gitignore
git add .
git status
git commit -m "Track the field plans"
```

## Restored

The plans are in the history at last, and everybody's half-finished thoughts stay out of it.
