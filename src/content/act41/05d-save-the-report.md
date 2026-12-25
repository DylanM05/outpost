---
id: logbook-save-report
kind: code
language: python
title: Save the report
system: Terminal window
symbol: equipment
scene: tests
skills: python-cli, python-text
---

## Briefing

The librarian wants each count saved in a file, so it can be filed with the volume. She also wants one running list of every volume that has been counted.

## Objective

Write a script that runs as `python3 main.py PATH REPORT`. Both arguments are always given. `PATH` is an existing UTF-8 file.

1. Count the words in `PATH` using whitespace splitting.
2. Write `Words N` to the file named by `REPORT`. If that file already exists, replace what was in it.
3. Add the line `PATH N`, with the actual path and count, to the end of `history.txt` in the folder you run the script from. Keep every line already there. If the file doesn't exist yet, create it.

End each line you write with one newline. Print nothing, and finish with status 0.

For example, `python3 main.py notes.txt report.txt` on a file containing `blue sky` puts `Words 2` in `report.txt` and adds `notes.txt 2` to `history.txt`.

## Concept

So far `open` has only read files. A second argument, the **mode**, says what you want to do:

| Mode | What happens |
|---|---|
| `"r"` | Read. This is what you get if you leave the mode out. |
| `"w"` | Write. Creates the file, or **empties it first** if it exists. |
| `"a"` | Append. Creates the file if needed, and adds to the end of what's there. |

```python
with open("summary.txt", "w", encoding="utf-8") as stream:
    stream.write("Volumes 3\n")
```

`stream.write` takes one piece of text. Unlike `print`, it doesn't add a newline, so put `\n` at the end of each line yourself.

Choose the mode with care. `"w"` empties the file as soon as it opens, before you write anything, and the old text is gone. Use it for a file you make fresh each time. Use `"a"` for a log or a history that should grow.

The `with` block matters even more here. Python may hold back some of your text for a while. When the block ends, it closes the file, and the text is saved.

You met the same pair in the shell: `>` replaces a file, and `>>` adds to it.

## Setup

```text
python-cli
```

## Hints

1. There are three files here: one to read, one to replace and one to add to. Decide the mode for each before you write any code.
2. Read and count first. Then open the report with `"w"` and the history with `"a"`, each in its own `with` block.
3. For the history, use `with open("history.txt", "a", encoding="utf-8") as stream:` and then `stream.write(f"{path} {words}\n")`.

## Starter: guided

```diff
-with open("history.txt", "a", encoding="utf-8") as stream:
+# What happens to the lines already in the history?
+with open("history.txt", "w", encoding="utf-8") as stream:
```

## Starter: standard

```python
import sys

path, report = sys.argv[1], sys.argv[2]
with open(path, encoding="utf-8") as stream:
    words = len(stream.read().split())
# Write the report, then add a line to history.txt.
```

## Starter: challenge

```python

```

## Checks

```python
expect("Write a new report", lambda: run_cli(["a.txt", "report.txt"], {"a.txt": "blue sky"}, ["report.txt"]),
       (0, "", "", {"report.txt": b"Words 2\n"}))
expect("Replace an old report", lambda: run_cli(["a.txt", "report.txt"], {"a.txt": "rain", "report.txt": "Words 9000\nold notes\n"}, ["report.txt"]),
       (0, "", "", {"report.txt": b"Words 1\n"}), "Open the report in the mode that empties the file first.")
expect("Keep the earlier history", lambda: run_cli(["b.txt", "out.txt"], {"b.txt": "one two three", "history.txt": "a.txt 2\n"}, ["history.txt"]),
       (0, "", "", {"history.txt": b"a.txt 2\nb.txt 3\n"}), "Open the history in the mode that adds to the end.")
```

## Hidden checks

```python
expect("Start a history", lambda: run_cli(["b.txt", "out.txt"], {"b.txt": "one two"}, ["history.txt", "out.txt"]),
       (0, "", "", {"history.txt": b"b.txt 2\n", "out.txt": b"Words 2\n"}))
expect("Accented path", lambda: run_cli(["été.txt", "out.txt"], {"été.txt": "É à"}, ["history.txt"]),
       (0, "", "", {"history.txt": "été.txt 2\n".encode()}))
expect("Empty volume", lambda: run_cli(["blank", "out.txt"], {"blank": ""}, ["history.txt", "out.txt"]),
       (0, "", "", {"history.txt": b"blank 0\n", "out.txt": b"Words 0\n"}))
expect("The volume is unchanged", lambda: run_cli(["b.txt", "out.txt"], {"b.txt": "one two"}, ["b.txt"]),
       (0, "", "", {"b.txt": b"one two"}))
```

## Solution

```python
import sys

path, report = sys.argv[1], sys.argv[2]
with open(path, encoding="utf-8") as stream:
    words = len(stream.read().split())
with open(report, "w", encoding="utf-8") as stream:
    stream.write(f"Words {words}\n")
with open("history.txt", "a", encoding="utf-8") as stream:
    stream.write(f"{path} {words}\n")
```

## Restored

Each volume goes back on the shelf with its report. The history gains one line per volume and never loses the ones before.
