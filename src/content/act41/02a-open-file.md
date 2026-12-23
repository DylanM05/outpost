---
id: logbook-open-file
kind: code
language: python
title: Read the whole field log
system: Document cart
symbol: equipment
scene: tests
skills: python-cli, python-text
---

## Briefing

The librarian can select a file, but the preview shows only its first line. Some notes use accented characters.

## Objective

Write a script that takes exactly one supplied path and writes the entire UTF-8 text file to standard output. Preserve line breaks and add no extra newline. These files exist and use Unix line endings. Print nothing for an empty file.

For local practice, create `field.txt` in your project folder with two lines of notes. Run `python3 main.py field.txt` and compare the output to the file.

## Concept

A file stores bytes, which are numbers. An **encoding** is the rule for turning them into characters, and UTF-8 is the most common one. Name it so accented letters read the same on every computer.

Use `with open(path, encoding="utf-8") as stream:` to close a file even when an operation fails. Calling `stream.read()` reads the remaining text. Calling `stream.readline()` stops after one line. `print(text, end="")` avoids adding a second line ending when the file already has one.

## Setup

```text
python-cli
```

## Hints

1. The file path comes from `sys.argv[1]`.
2. Use the operation that consumes all remaining characters.
3. Inside the `with` block, `text = stream.read()`. Then `print(text, end="")`.

## Starter: guided

```diff
-    text = stream.read()
+    # Does this call stop at the first line break?
+    text = stream.readline()
```

## Starter: standard

```python
import sys

path = sys.argv[1]
# Open the path and print the contents.
```

## Starter: challenge

```python

```

## Checks

```python
expect("One line", lambda: run_cli(["a.txt"], {"a.txt": "Snow"}), (0, 'Snow', ''))
expect("Two lines", lambda: run_cli(["logs/b.txt"], {"logs/b.txt": "Wind\nCafé\n"}), (0, 'Wind\nCafé\n', ''))
```

## Hidden checks

```python
expect("Empty", lambda: run_cli(["empty"], {"empty": ""}), (0, '', ''))
expect("No final newline", lambda: run_cli(["two words"], {"two words": "a\n\nb"}), (0, 'a\n\nb', ''))
```

## Solution

```python
import sys

with open(sys.argv[1], encoding="utf-8") as stream:
    text = stream.read()
print(text, end="")
```

## Restored

The librarian sees the last line as clearly as the first.
