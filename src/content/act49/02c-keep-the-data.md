---
id: keep-the-data
kind: terminal
title: Keep the data
system: Project build
symbol: equipment
scene: files
skills: python-cli, commits
---

## Checks

```python
project = "~/project"
brief = (read("~/.project-brief") or "").strip()
check("Original brief", brief == (read(project + "/brief.txt") or "").strip(), "Keep the original brief. To switch, return to Choose your project.")
known = brief in ("fieldlog", "stockroom", "tides")
check("Project selected", known or brief == "own", "Check brief.txt against the four choices.")
base = (read("~/.project-base") or "").strip()
head = rev(project)
check("New checkpoint", head and head != base, "Commit this step in ~/project.")
check("Core file", is_file(project + "/core.py"), "Keep core.py in the project.")
if known or brief == "own":
    script = brief + ".py"
    check("Command file", is_file(project + "/" + script), "Create " + script + ".")
    check("Help works", run("python3 " + script + " --help", copy_of(project)).code == 0, "Make --help exit successfully.")
```

## Hidden checks

```python
if known:
    folder = sh("mktemp -d")
    check("Committed project", run("set -o pipefail; git -C ~/project archive HEAD | tar -x", folder).code == 0, "Commit your code in ~/project.")
    if brief == "tides":
        run("printf '%s\\n' Bay,2.5 Pier,2 West,3 > levels.csv", folder)
    def command(args, expected=None):
        result = run("python3 " + script + " " + args, folder)
        check(args, result.code == 0 and (expected is None or result.out.splitlines() == expected), "Try the commands in sequence and compare each line.")
    if brief == "fieldlog":
        command("add 'Blue ice'")
        command("add Rain")
        command("search ICE", ["Blue ice"])
        command("list", ["Blue ice", "Rain"])
    elif brief == "stockroom":
        command("add oats 5")
        command("take oats 2")
        command("show", ["oats 3"])
        check("No overdraft", run("python3 stockroom.py take oats 4", folder).code != 0, "Reject a withdrawal below zero.")
        command("show", ["oats 3"])
    else:
        command("report levels.csv --limit 2", ["Bay", "West"])
        command("report levels.csv --limit 3", [])
```

## Solution

```bash
cd ~/project
sed -i '/^print(args.command)/d' fieldlog.py
cat >> fieldlog.py <<'PY'
if args.command == "add":
    add_entry("notes.jsonl", args.text, [])
else:
    word = args.word if args.command == "search" else ""
    for note in search("notes.jsonl", word):
        print(note["text"])
PY
git add fieldlog.py && git commit -qm 'Keep notes between runs'
```

## Briefing

Yesterday’s shift wrote a note. Today’s shift needs to find it, even after the first command has exited.

## Objective

Connect the command to `core.py`. Work in `~/project`. Commit all the code the command needs. Leave sample data out of Git. For the named briefs print only the requested lines and exit successfully on valid input.

- **fieldlog**. Save each `add` with empty tags. After `add "Blue ice"` and `add Rain`, `search ICE` prints `Blue ice`. `list` prints both texts in order, one per line.
- **stockroom**. Start empty. After `add oats 5` and `take oats 2`, `show` prints `oats 3`. Print one item and count per line. Taking too much must exit nonzero and leave the file unchanged.
- **tides**. Load the file on each run. For lines `Bay,2.5`, `Pier,2` and `West,3`, `report levels.csv --limit 2` prints `Bay` and `West` on separate lines. At limit 3 print nothing.
- **own**. Save and load one useful piece of data. Choose the format yourself. Keep `core.py` and `python3 own.py --help` working. Only the files, help and new commit are checked.

## Concept

Each invocation starts with fresh variables. Choose a fixed data file for notes or stock. For tides the user already supplies a file. Submit runs several commands in a fresh copy of your last commit. Files you created while trying the command stay in your working folder.

## Hints

1. Try the example from the terminal twice. Check which files changed with `git status`.
2. Use `search(path, "")` to list notes, `json.dump` to save stock after a successful adjustment, or `alerts(read_levels(path), limit)` to find high water.
3. Remove the temporary print of the action. Print each result in a loop, then stage just the code and commit it.

## Restored

The next shift can read the same records from a fresh terminal.
