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
    folder = copy_of(snap)
    if brief == "tides":
        run("printf '%s\\n' Bay,2.5 Pier,2 West,3 > levels.csv", folder)
    def command(args, expected=None):
        result = run("python3 " + script + " " + args, folder, timeout=30)
        if expected is None:
            expect(args + " exit code", result.code, 0, "Try this command from a fresh clone.")
        else:
            expect(args, (result.code, result.out.splitlines()), (0, expected),
                   "Run the commands in sequence. Each starts a new Python process.")
    if brief == "fieldlog":
        command("add 'Blue ice'")
        command("add Rain")
        command("search ICE", ["Blue ice"])
        command("list", ["Blue ice", "Rain"])
    elif brief == "stockroom":
        command("add oats 5")
        command("take oats 2")
        command("show", ["oats 3"])
        check("No overdraft", run("python3 stockroom.py take oats 4", folder, timeout=30).code != 0, "Reject a withdrawal below zero.")
        command("show", ["oats 3"])
    else:
        command("report levels.csv --limit 2", ["Bay", "West"])
        command("report levels.csv --limit 3", [])
```

## Hidden checks

```python
if known and is_dir(snap):
    if brief == "fieldlog":
        command("add 'Thin ice'")
        command("search ice", ["Blue ice", "Thin ice"])
    elif brief == "stockroom":
        command("add oats 4")
        command("show", ["oats 7"])
    else:
        run("printf '%s\\n' West,1 Bay,4 > levels.csv", folder)
        command("report levels.csv --limit 2", ["Bay"])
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

Each invocation starts with fresh variables. Choose a fixed data file for notes or stock. For tides the user already supplies a file. For a named brief, Check runs the examples above in a fresh copy of your last commit. Submit changes the inputs. For your own project, close the first command, then use a second command to read back what you saved. Files you created while trying the command stay in your working folder.

## Hints

1. Try the example from the terminal twice. Check which files changed with `git status`.
2. Use `search(path, "")` to list notes, `json.dump` to save stock after a successful adjustment, or `alerts(read_levels(path), limit)` to find high water.
3. Remove the temporary print of the action. Print each result in a loop, then stage just the code and commit it.

## Restored

The next shift can read the same records from a fresh terminal.
