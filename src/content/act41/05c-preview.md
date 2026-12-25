---
id: logbook-preview
kind: code
language: python
title: Build a report preview
system: Terminal window
symbol: equipment
scene: tests
skills: python-cli, python-text
---

## Briefing

The first field test will show only the most frequent letter. Combine reading, counting and ranking into one command.

## Objective

Write a script that reads one supplied, existing UTF-8 file. Lowercase its text and count only alphabetic characters. Print the most frequent letter, one space and its count. Break ties by increasing Python string order. Print `No letters` if the document contains none. End with one newline.

## Concept

A command can connect small transformations. Read the document, update a dictionary, then choose a winner. To select the first ranked letter, sort the keys by `(-counts[key], key)` and take the first entry. Handle an empty dictionary before selecting an entry.

## Setup

```text
python-cli
```

## Hints

1. Use the lowercased text for counting.
2. For a tie, an earlier letter wins even if it appeared later in the file.
3. If `counts` is empty, print `No letters`. Otherwise take item `[0]` of `sorted(counts, key=lambda ch: (-counts[ch], ch))`.

## Starter: guided

```diff
-    first = sorted(counts, key=lambda ch: (-counts[ch], ch))[0]
+    # Which letter should win a tie?
+    first = sorted(counts, key=lambda ch: -counts[ch])[0]
```

## Starter: standard

```python
import sys

with open(sys.argv[1], encoding="utf-8") as stream:
    text = stream.read()
# Count letters, rank them and print one result.
```

## Starter: challenge

```python

```

## Checks

```python
expect("Clear winner", lambda: run_cli(["x"], {"x": "oOoP!"}), (0, 'o 3\n', ''))
expect("Tie", lambda: run_cli(["y"], {"y": "Z a"}), (0, 'a 1\n', ''))
expect("Only symbols", lambda: run_cli(["z"], {"z": "123..."}), (0, 'No letters\n', ''))
```

## Hidden checks

```python
expect("Accented characters", lambda: run_cli(["notes"], {"notes": "Éé AA é"}), (0, 'é 3\n', ''))
expect("Empty", lambda: run_cli(["blank"], {"blank": ""}), (0, 'No letters\n', ''))
```

## Solution

```python
import sys

with open(sys.argv[1], encoding="utf-8") as stream:
    text = stream.read()
counts = {}
for ch in text.lower():
    if ch.isalpha():
        counts[ch] = counts.get(ch, 0) + 1
if counts:
    first = sorted(counts, key=lambda ch: (-counts[ch], ch))[0]
    print(first, counts[first])
else:
    print("No letters")
```

## Restored

The preview agrees with the handwritten count on the test page.
