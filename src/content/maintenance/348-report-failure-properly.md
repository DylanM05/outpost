---
id: maintenance-report-failure-properly
title: Fail where the scheduler can see
system: Terminal window
symbol: equipment
scene: tests
skills: python-cli
reviewSkill: python-cli
prerequisite: logbook-file-errors
---

## Briefing

The night scheduler runs this command and stores what it prints. Last night it stored `Cannot read depths.txt` as a snow depth and marked the job as a success.

## Objective

Fix the script so other programs can tell when it failed. It is run with one path, and prints the largest number in that file. Every file it can read holds at least one number, and only numbers.

- With anything other than exactly one argument, print `Usage: main.py PATH` to standard error and exit with status 2.
- If the file can't be opened or decoded, print `Cannot read PATH` to standard error, with the real path, and exit with status 1.
- When it succeeds, it must keep printing the largest number to standard output, with status 0.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Setup

```text
python-cli
```

## Hints

1. Another program sees two separate things: where the text went, and the exit status.
2. `sys.exit()` with nothing in the parentheses means success.
3. Add `file=sys.stderr` to both messages. Use `sys.exit(2)` for the usage mistake and `sys.exit(1)` for the unreadable file.

## Starter

```python
import sys

if len(sys.argv) != 2:
    print("Usage: main.py PATH")
    sys.exit()
path = sys.argv[1]
try:
    with open(path, encoding="utf-8") as stream:
        text = stream.read()
except (OSError, UnicodeError):
    print(f"Cannot read {path}")
    sys.exit()
depths = []
for word in text.split():
    depths.append(float(word))
print(max(depths))
```

## Checks

```python
expect("Largest depth", lambda: run_cli(["depths.txt"], {"depths.txt": "12.5\n40\n31\n"}), (0, "40.0\n", ""))
expect("Missing file", lambda: run_cli(["depths.txt"]), (1, "", "Cannot read depths.txt\n"))
expect("No arguments", lambda: run_cli([]), (2, "", "Usage: main.py PATH\n"))
```

## Hidden checks

```python
expect("Too many arguments", lambda: run_cli(["a", "b"], {"a": "1", "b": "2"}), (2, "", "Usage: main.py PATH\n"))
expect("Bad encoding", lambda: run_cli(["raw"], {"raw": b"\xff\xfe"}), (1, "", "Cannot read raw\n"))
expect("Below zero", lambda: run_cli(["low"], {"low": "-4 -2.5"}), (0, "-2.5\n", ""))
```

## Solution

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
depths = []
for word in text.split():
    depths.append(float(word))
print(max(depths))
```

## Restored

The scheduler retries a failed job on its own, and the snow table holds only numbers.
