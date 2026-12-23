---
id: maintenance-count-many-volumes
title: Take a whole shelf at once
system: Terminal window
symbol: equipment
scene: tests
skills: python-cli
reviewSkill: python-cli
prerequisite: logbook-file-errors
---

## Briefing

The word counter works on one volume. The librarian has a shelf of them, and one damaged file shouldn't stop the count.

## Objective

Change the script so it accepts one or more paths. For each path, in the order given, print the path, a space and the number of words in the file.

- If a file can't be opened or decoded, print `Cannot read PATH` to standard error, with the real path, and carry on with the next one.
- After the last path, exit with status 1 if any file couldn't be read, or status 0 if all of them could.
- With no paths, print `Usage: main.py PATH...` to standard error and exit with status 2.

For example, `python3 main.py a.txt b.txt` could print:

```text
a.txt 120
b.txt 87
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Setup

```text
python-cli
```

## Hints

1. Which lines should run once for every path, and which only once for the whole command?
2. `sys.argv[1:]` is the list of paths, without the script's name.
3. Exiting inside the loop would skip the rest. Set a variable such as `failed = True` and choose the exit status after the loop.

## Starter

```python
import sys

if len(sys.argv) != 2:
    print("Usage: main.py PATH", file=sys.stderr)
    sys.exit(2)
path = sys.argv[1]
try:
    with open(path, encoding="utf-8") as stream:
        text = stream.read()
except (OSError, UnicodeError):
    print(f"Cannot read {path}", file=sys.stderr)
    sys.exit(1)
print(path, len(text.split()))
```

## Checks

```python
expect("One path", lambda: run_cli(["a.txt"], {"a.txt": "blue sky"}), (0, "a.txt 2\n", ""))
expect("Two paths", lambda: run_cli(["b.txt", "a.txt"], {"a.txt": "blue sky", "b.txt": "fog"}), (0, "b.txt 1\na.txt 2\n", ""))
expect("Carry on after a missing file", lambda: run_cli(["gone", "a.txt"], {"a.txt": "blue sky"}), (1, "a.txt 2\n", "Cannot read gone\n"))
```

## Hidden checks

```python
expect("No paths", lambda: run_cli([]), (2, "", "Usage: main.py PATH...\n"))
expect("Two damaged files", lambda: run_cli(["x", "a", "y"], {"x": b"\xff", "a": "", "y": b"ok \xff"}), (1, "a 0\n", "Cannot read x\nCannot read y\n"))
expect("The last file is missing", lambda: run_cli(["a", "gone"], {"a": "one"}), (1, "a 1\n", "Cannot read gone\n"))
```

## Solution

```python
import sys

paths = sys.argv[1:]
if len(paths) == 0:
    print("Usage: main.py PATH...", file=sys.stderr)
    sys.exit(2)
failed = False
for path in paths:
    try:
        with open(path, encoding="utf-8") as stream:
            text = stream.read()
    except (OSError, UnicodeError):
        print(f"Cannot read {path}", file=sys.stderr)
        failed = True
        continue
    print(path, len(text.split()))
if failed:
    sys.exit(1)
```

## Restored

A whole shelf goes through in one command. The two damaged volumes are named, and every other count is on the label.
