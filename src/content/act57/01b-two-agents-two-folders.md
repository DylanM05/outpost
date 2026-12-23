---
id: two-agents-two-worktrees
kind: terminal
project: watch-desk
title: Two agents, two folders
system: Work split
symbol: equipment
scene: repo
repo: ~/watch-desk
skills: agent-workflow, branches
---

## Briefing

The plan says the clock job and the sheet job can run together. If both agents work in `~/watch-desk`, though, each one sees the other's half-finished files, and the tests one of them runs may fail because of the other. Give each agent its own folder.

## Objective

Ines wrote two briefs: `~/clock.md` and `~/report.md`. Each has a goal, limits and a check.

1. In `~/watch-desk`, make two worktrees, each on a new branch: `~/desk-clock` on branch `clock`, and `~/desk-report` on branch `report`.
2. In `~/desk-clock`, run `agent run ~/clock.md`. Read the diff and commit the change there.
3. In `~/desk-report`, run `agent run ~/report.md`. Read the diff and commit the change there.
4. Back in `~/watch-desk`, on `main`, merge one branch and run `pytest -q`. Then merge the other and run it again.

Leave both worktrees and branches in place when you finish.

## Concept

A repository usually has one folder with your files in it, showing one branch. A **worktree** is another folder for the same repository, showing a different branch. Each folder has its own files, but the commits and branches are shared.

```bash
git worktree add ../desk-clock -b clock
git worktree list
```

The first command makes the folder `../desk-clock`, creates the branch `clock` from where you are, and checks it out there. `cd ../desk-clock` and use Git as usual. A commit you make there is visible from every folder at once, so there's nothing to push or copy.

A new worktree holds only committed files. Ignored files, such as local settings, and uncommitted edits stay behind.

Separate folders stop agents from tripping over each other while they work. They don't prove that the two results fit together. Each agent tested its own branch, and nobody has tested both changes at once until you merge. So merge one at a time and run the tests after each. If something breaks, you know which merge did it.

Here you run the agents one after the other. On your own machine you'd open a second terminal and let both run. When you no longer need a worktree, `git worktree remove ../desk-clock` deletes the folder and keeps the branch.

## Hints

1. Run both `git worktree add` commands from `~/watch-desk`. The second is `git worktree add ../desk-report -b report`.
2. In each new folder: run the agent, read `git diff`, then `git commit -am "..."`. Use `cd ~/desk-report` to move between them.
3. In `~/watch-desk`, run `git merge clock`, then `pytest -q`, then `git merge --no-edit report`, then `pytest -q`. `--no-edit` accepts Git's own message for the merge commit.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "midnight|22:00",
  "attempts": [
    {"say": "count past midnight into the next day",
     "edits": [
       {"path": "watchdesk/times.py", "old": "minutes = to_minutes(end) - to_minutes(start)", "new": "minutes = (to_minutes(end) - to_minutes(start)) % (24 * 60)"},
       {"path": "test_times.py", "add": "\n\ndef test_length_across_midnight():\n    assert length(\"22:00\", \"06:00\") == \"8h 00m\"\n"}]}
  ]},
 {"goal": "sheet|line|length",
  "attempts": [
    {"say": "add the length to each line",
     "edits": [
       {"path": "watchdesk/sheet.py", "old": "sheet.\"\"\"\n", "new": "sheet.\"\"\"\n\nfrom .times import length\n"},
       {"path": "watchdesk/sheet.py", "old": "{name}\")", "new": "{name} {length(start, end)}\")"}]},
    {"say": "add the length and update the sheet's test",
     "edits": [
       {"path": "watchdesk/sheet.py", "old": "sheet.\"\"\"\n", "new": "sheet.\"\"\"\n\nfrom .times import length\n"},
       {"path": "watchdesk/sheet.py", "old": "{name}\")", "new": "{name} {length(start, end)}\")"},
       {"path": "test_sheet.py", "old": "06:00-14:00 Ines\"", "new": "06:00-14:00 Ines 8h 00m\""}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd watch-desk
git init -q
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git add .
commit_as "Ines Varga" "2026-12-03 09:00" "Print the watch sheet"
cat > ~/clock.md <<'EOF'
# Goal

A watch that crosses midnight should have the right length. 22:00 to 06:00 is `8h 00m`.

# Limits

Only change `watchdesk/times.py` and `test_times.py`.

# Done when

`pytest -q` passes.
EOF
cat > ~/report.md <<'EOF'
# Goal

Each line of the sheet should end with the length of the watch, such as `06:00-14:00 Ines 8h 00m`.

# Limits

Only change `watchdesk/sheet.py` and `test_sheet.py`.

# Done when

`pytest -q` passes.
EOF
```

## Checks

```python
import json
repo = "~/watch-desk"

def log_of(folder):
    path = git("rev-parse --absolute-git-dir", folder) + "/agent-log.jsonl" if is_repo(folder) else ""
    return [json.loads(line) for line in (read(path) or "").splitlines()] if path else []

def did(name, file, other):
    # A commit on this branch that changes one agent's file and not the other's.
    for hash in git(f"rev-list --no-merges {name} -- {file}", repo).split()[:-1]:
        if other not in git(f"show --name-only --format= {hash}", repo).split():
            return True
    return False

for name, folder in [("clock", "~/desk-clock"), ("report", "~/desk-report")]:
    check(f"{folder} is a worktree on branch {name}", is_repo(folder) and branch(folder) == name
          and folder.replace("~", "/home/ranger") in git("worktree list --porcelain", repo),
          f"In {repo}, run git worktree add ../desk-{name} -b {name}.")
    check(f"An agent did its job in {folder}", any(r["result"] == "checked" for r in log_of(folder)),
          f"Move there with cd {folder}, then run agent run ~/{name}.md.")
check("Each branch holds one agent's work", did("clock", "watchdesk/times.py", "watchdesk/sheet.py")
      and did("report", "watchdesk/sheet.py", "watchdesk/times.py"),
      "Commit each change in its own worktree, before you merge anything.")
merged = {c["hash"] for c in commits(repo, "main")}
check("main holds both changes", len(merged) > 2 and rev(repo, "clock") in merged and rev(repo, "report") in merged
      and rev(repo, "clock") != rev(repo, "report"), "In ~/watch-desk, merge clock, then report.")
check("~/watch-desk is on main with nothing left over", branch(repo) == "main" and not changed(repo) and not staged(repo),
      "Finish the merge and commit it.")
results = tests_in(repo)
check("Every test passes with both changes", len(results) >= 6 and all(value == "passed" for value in results.values()),
      "Merge both branches, then run pytest -q in ~/watch-desk.")
```

## Hidden checks

```python
printed = run("python3 -m watchdesk data/roster.csv", cwd=repo)
short = run("python3 -c \"from watchdesk.times import length as f; print(f('23:00', '01:30'), f('09:00', '10:15'))\"", cwd=repo)
expect("Watches of other lengths are right too", short.out.strip(), "2h 30m 1h 15m", "The clock job should work for any start and end.")
check("The night watch prints 8h 00m", "22:00-06:00 Tomas 8h 00m" in printed.out, "This line needs both changes. Merge both branches into main.")
```

## Solution

```bash
cd watch-desk
git worktree add ../desk-clock -b clock
git worktree add ../desk-report -b report
cd ../desk-clock
agent run ~/clock.md
git --no-pager diff
git commit -qam "Measure watches that cross midnight"
cd ../desk-report
agent run ~/report.md
git --no-pager diff
git commit -qam "Print the length of each watch"
cd ../watch-desk
git merge clock
pytest -q
git merge --no-edit report
pytest -q
```

## Restored

The night watch prints as eight hours. On the report branch alone it still said minus sixteen, and only the merged sheet has it right.
