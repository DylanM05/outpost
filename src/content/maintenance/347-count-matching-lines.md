---
id: maintenance-count-matching-lines
title: Count the matching lines
system: Terminal window
symbol: equipment
scene: tests
skills: python-cli
reviewSkill: python-cli
prerequisite: logbook-file-errors
---

## Briefing

The librarian wants to know how many lines of a volume mention a word, without opening it. The answer goes straight to the label printer.

## Objective

Write a script that is run with a word and a path: `python3 main.py WORD PATH`. Read the file as UTF-8 and print how many of its lines contain the word. Capital letters matter, and the word may be part of a longer one. A line that contains it twice counts once.

- With anything other than exactly two arguments, print `Usage: main.py WORD PATH` to standard error and exit with status 2.
- If the file can't be opened or decoded, print `Cannot read PATH` to standard error, with the real path, and exit with status 1.
- On success, print only the number and exit with status 0.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Setup

```text
python-cli
```

## Hints

1. Write the three endings first: a wrong number of arguments, an unreadable file, and success.
2. `sys.argv` also holds the script's name, so two arguments make a length of 3.
3. Read the text inside `try:`, and catch `(OSError, UnicodeError)`. Then loop over the lines and test `word in line`.

## Starter

```python
```

## Checks

```python
expect("Count lines, not words", lambda: run_cli(["snow", "log"], {"log": "snow on snow\nclear\nmore snow\n"}), (0, "2\n", ""))
expect("Missing path", lambda: run_cli(["snow"]), (2, "", "Usage: main.py WORD PATH\n"))
expect("Missing file", lambda: run_cli(["snow", "gone.txt"]), (1, "", "Cannot read gone.txt\n"))
```

## Hidden checks

```python
expect("No matches", lambda: run_cli(["fog", "log"], {"log": "Fog bank\n"}), (0, "0\n", ""))
expect("Inside a longer word", lambda: run_cli(["ice", "log"], {"log": "notice\nice"}), (0, "2\n", ""))
expect("Too many arguments", lambda: run_cli(["a", "b", "c"], {"b": "a"}), (2, "", "Usage: main.py WORD PATH\n"))
expect("Bad encoding", lambda: run_cli(["a", "raw"], {"raw": b"a\n\xff"}), (1, "", "Cannot read raw\n"))
```

## Solution

```python
import sys

if len(sys.argv) != 3:
    print("Usage: main.py WORD PATH", file=sys.stderr)
    sys.exit(2)
word = sys.argv[1]
path = sys.argv[2]
try:
    with open(path, encoding="utf-8") as stream:
        text = stream.read()
except (OSError, UnicodeError):
    print(f"Cannot read {path}", file=sys.stderr)
    sys.exit(1)
count = 0
for line in text.split("\n"):
    if word in line:
        count += 1
print(count)
```

## Restored

The label printer gets one clean number per volume. When a file is missing, only the operator hears about it.
