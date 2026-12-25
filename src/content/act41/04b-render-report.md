---
id: logbook-render-report
kind: code
language: python
title: Print the shelf report
system: Print desk
symbol: controller
scene: tests
skills: python-text, strings
---

## Briefing

The librarian needs a compact report that fits on a narrow strip. The totals should still make sense when no letters were found.

## Objective

Write `render(path, words, rows)`. Return one string. Start with `File ` followed by the path, then `Words ` followed by the number on the next line. For each supplied pair add a line with the letter, one space and the count, in the supplied order. Do not include a final newline. For example, `render("a.txt", 2, [("r", 3)])` returns

```text
File a.txt
Words 2
r 3
```

## Concept

Build a list of complete lines first. Use an f-string to insert each value, then join the list with `"\n".join(lines)`. A separator appears only between lines. The command will add its own final line ending when it prints the report.

## Hints

1. The two heading lines are always present.
2. Unpack the letter first and its count second.
3. Start with `lines = [f"File {path}", f"Words {words}"]`, append one line per pair, then return `"\n".join(lines)`.

## Starter: guided

```diff
-        lines.append(f"{letter} {count}")
+        # Which column should the eye meet first?
+        lines.append(f"{count} {letter}")
```

## Starter: standard

```python
def render(path, words, rows):
    lines = []
    return "\n".join(lines)
```

## Starter: challenge

```python

```

## Checks

```python
expect("Empty report", lambda: get("render")("blank", 0, []), 'File blank\nWords 0')
expect("One letter", lambda: get("render")("a.txt", 2, [("r", 3)]), 'File a.txt\nWords 2\nr 3')
```

## Hidden checks

```python
expect("Keep supplied order", lambda: get("render")("field notes", 11, [("z", 12), ("b", 1)]), 'File field notes\nWords 11\nz 12\nb 1')
```

## Solution

```python
def render(path, words, rows):
    lines = [f"File {path}", f"Words {words}"]
    for letter, count in rows:
        lines.append(f"{letter} {count}")
    return "\n".join(lines)
```

## Restored

The printed strip contains a clear heading and one row per letter.
