---
id: logbook-usage
kind: code
language: python
title: Signal a usage mistake
system: Terminal window
symbol: equipment
scene: tests
skills: python-cli
---

## Briefing

Another team is piping the command into a label printer. An explanation of a bad invocation must stay off the printed labels.

## Objective

Write a script that accepts exactly one argument after the script name. When it has one, print its value to standard output and finish with status 0. Otherwise print `Usage: main.py PATH` to standard error and exit with status 2. Each printed line ends with one newline.

## Concept

Programs communicate results through standard output and diagnostics through standard error. Send an explanation to the second stream with `print(message, file=sys.stderr)`. A shell can read the integer exit status separately. Use `sys.exit(2)` to signal an invocation error. On a local Unix shell run `echo $?` immediately afterwards to inspect the status.

## Setup

```text
python-cli
```

## Hints

1. The script name is an extra item in sys.argv.
2. Check both a missing argument and an extra argument.
3. When `len(sys.argv) != 2`, print the usage line with `file=sys.stderr`, then call `sys.exit(2)`.

## Starter: guided

```diff
-    print("Usage: main.py PATH", file=sys.stderr)
+    # Which stream is reserved for diagnostics?
+    print("Usage: main.py PATH", file=sys.stdout)
```

## Starter: standard

```python
import sys

if len(sys.argv) == 2:
    print(sys.argv[1])
```

## Starter: challenge

```python

```

## Checks

```python
expect("One argument", lambda: run_cli(["west"]), (0, 'west\n', ''))
expect("Missing argument", lambda: run_cli([]), (2, '', 'Usage: main.py PATH\n'))
```

## Hidden checks

```python
expect("Too many paths", lambda: run_cli(["a", "b"]), (2, '', 'Usage: main.py PATH\n'))
expect("Quoted name", lambda: run_cli(["field notes"]), (0, 'field notes\n', ''))
```

## Solution

```python
import sys

if len(sys.argv) != 2:
    print("Usage: main.py PATH", file=sys.stderr)
    sys.exit(2)
print(sys.argv[1])
```

## Restored

Invocation errors reach the operator without reaching the printer.
