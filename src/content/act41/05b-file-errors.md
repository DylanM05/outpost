---
id: logbook-file-errors
kind: code
language: python
title: Handle unreadable volumes
system: Terminal window
symbol: equipment
scene: tests
skills: python-cli, errors
---

## Briefing

The scanner occasionally exports an invalid file. The operator needs a short, consistent error message for a missing volume or a failed decode.

## Objective

Write a script accepting one supplied path. Read it as UTF-8. On success print the word count using whitespace splitting. If opening or reading raises `OSError` or `UnicodeError`, print `Cannot read PATH` to standard error with the actual path, then exit 1. On success exit 0. Include a newline after each message.

## Concept

Opening a missing file can raise `FileNotFoundError`, a subclass of `OSError`. Decoding the wrong bytes can raise `UnicodeDecodeError`, a subclass of `UnicodeError`. A single `except (OSError, UnicodeError):` handles both while letting unrelated programming mistakes remain visible. Put the open and read operations together inside the try block.

## Setup

```text
python-cli
```

## Hints

1. Use the path from sys.argv in the error message.
2. The printer must receive no output on failure.
3. Put the `with open(...)` block inside `try:`. In `except (OSError, UnicodeError):`, print to `sys.stderr` and call `sys.exit(1)`.

## Starter: guided

```diff
-except (OSError, UnicodeError):
+# Extend this handler to cover files that open but cannot be decoded.
+except OSError:
```

## Starter: standard

```python
import sys

path = sys.argv[1]
# Read the volume and report any error.
```

## Starter: challenge

```python

```

## Checks

```python
expect("Readable file", lambda: run_cli(["a"], {"a": "blue sky"}), (0, '2\n', ''))
expect("Missing file", lambda: run_cli(["gone.txt"]), (1, '', 'Cannot read gone.txt\n'))
expect("Invalid bytes", lambda: run_cli(["bad"], {"bad": b"\xff\xfe"}), (1, '', 'Cannot read bad\n'))
```

## Hidden checks

```python
expect("Invalid byte after valid words", lambda: run_cli(["notes"], {"notes": b"sun and snow\xff"}), (1, '', 'Cannot read notes\n'))
expect("Empty volume", lambda: run_cli(["empty"], {"empty": ""}), (0, '0\n', ''))
```

## Solution

```python
import sys

path = sys.argv[1]
try:
    with open(path, encoding="utf-8") as stream:
        text = stream.read()
except (OSError, UnicodeError):
    print(f"Cannot read {path}", file=sys.stderr)
    sys.exit(1)
print(len(text.split()))
```

## Restored

The operator can separate unreadable volumes from valid empty pages.
