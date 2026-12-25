---
id: logbook-arguments
kind: code
language: python
title: Choose the requested volume
system: Reading room
symbol: instrument
scene: tests
skills: python-cli
---

## Briefing

The command should accept a different document on every run. One file name even has a space in it.

## Objective

Write a complete script using `sys.argv`. Print the first argument after the script name. If there is no argument, print `no volume`. Ignore extra arguments. Finish normally in both cases.

For example, `python3 main.py "log 7.txt"` prints `log 7.txt`. Outpost runs your script separately for each command and compares the exit status, standard output and standard error, in that order.

## Concept

On the relay, `argparse` handled options for `logscan`. This tool takes a single path, so `sys.argv` is enough.

Python stores command-line arguments in a list of strings. Position zero holds the script name. After the shell processes quoting, a path with spaces can be a single list entry. Check the list length before indexing. A normal return from the program gives status zero. Each print ends with a newline.

## Setup

```text
python-cli
```

## Hints

1. Import sys and inspect the length of sys.argv.
2. Which index follows the script name?
3. If `len(sys.argv) > 1`, print `sys.argv[1]`. Otherwise print `no volume`.

## Starter: guided

```diff
-    print(sys.argv[1])
+    # Is this position the script or the first user argument?
+    print(sys.argv[0])
```

## Starter: standard

```python
import sys

args = sys.argv
print("no volume")
```

## Starter: challenge

```python

```

## Checks

```python
expect("No arguments", lambda: run_cli([]), (0, 'no volume\n', ''))
expect("A quoted path", lambda: run_cli(["log 7.txt"]), (0, 'log 7.txt\n', ''))
```

## Hidden checks

```python
expect("Keep the first path", lambda: run_cli(["ridge/a.txt", "other"]), (0, 'ridge/a.txt\n', ''))
expect("Non-ASCII name", lambda: run_cli(["été.txt"]), (0, 'été.txt\n', ''))
```

## Solution

```python
import sys

if len(sys.argv) > 1:
    print(sys.argv[1])
else:
    print("no volume")
```

## Restored

The same command can open any named volume.
