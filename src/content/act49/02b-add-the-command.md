---
id: add-the-command
kind: terminal
title: Add the command
system: Project build
symbol: equipment
scene: files
skills: python-cli, commits
---

## Checks

```python
project = "~/project"
brief = PROJECT_START["brief"]
check("Original brief", brief == (read(project + "/brief.txt") or "").strip(), "Keep the original brief. To switch, return to Choose your project.")
known = brief in ("fieldlog", "stockroom", "tides")
check("Project selected", known or brief == "own", "Check brief.txt against the four choices.")
head = rev(project)
check("New checkpoint", head and head != PROJECT_START["base"], "Commit this step in ~/project.")
# Submit grades a fresh copy of the last commit, not the working folder.
snap = committed(project) or "/nonexistent"
check("Core file committed", is_file(snap + "/core.py"), "Keep core.py committed in the project.")
if known or brief == "own":
    script = brief + ".py"
    check("Command file committed", is_file(snap + "/" + script), "Create " + script + " and commit it.")
    check("Help works", run("python3 " + script + " --help", snap, timeout=30).code == 0, "Make --help exit successfully.")
if known and is_dir(snap):
    example = {"fieldlog": "add 'Blue ice'", "stockroom": "add oats 2", "tides": "report levels.csv --limit 2"}[brief]
    folder = copy_of(snap, {"levels.csv": "W,1\nE,3\n"})
    result = run("python3 " + script + " " + example, folder, timeout=30)
    check("Example command", result.code == 0, "Try " + example + " with your script.")
```

## Hidden checks

```python
if known and is_dir(snap):
    check("Reject unknown commands", run("python3 " + script + " unknown", folder, timeout=30).code != 0, "Return a nonzero exit code for unknown commands.")
```

## Solution

```bash
cd ~/project
cat > fieldlog.py <<'PY'
import argparse
from core import add_entry, search

parser = argparse.ArgumentParser()
commands = parser.add_subparsers(dest="command", required=True)
commands.add_parser("add").add_argument("text")
commands.add_parser("search").add_argument("word")
commands.add_parser("list")
args = parser.parse_args()
print(args.command)
PY
git add fieldlog.py && git commit -qm 'Parse note commands'
```

## Briefing

A teammate has a terminal open but no Python prompt. Give them a command they can discover with `--help`.

## Objective

In `~/project` create the script for your choice. Run it with `python3`. Make `--help` and valid commands exit with code zero. For the three supplied briefs, reject unknown commands with a nonzero exit code. Commit your work.

- `fieldlog.py` accepts `add "Blue ice"`, `search ice` and `list`.
- `stockroom.py` accepts `show`, `add oats 2` and `take oats 1`.
- `tides.py` accepts `report levels.csv --limit 2`. The file contains lines like `W,1`.
- `own.py` accepts your choice of arguments.

## Concept

Separate reading the arguments from saving the data. Check runs one example from your brief in a fresh copy of the commit. For now you can print the chosen action. Try a made-up action too and read its exit code with `echo $?`. The next checkpoint connects it to your functions.

## Hints

1. Use `argparse.ArgumentParser()` to get help and error messages.
2. Use `commands = parser.add_subparsers(dest="command", required=True)` and `commands.add_parser("add")` for an action.
3. Give each action its arguments with `add_argument`. Call `parser.parse_args()`, try the examples, then stage and commit the script.

## Restored

The terminal lists the actions available on this shift.
