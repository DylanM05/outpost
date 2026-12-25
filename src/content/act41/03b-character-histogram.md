---
id: logbook-character-histogram
kind: code
language: python
title: Build the character histogram
system: Letter case
symbol: instrument
scene: tests
skills: python-text, dictionaries
---

## Briefing

A scanner defect repeats punctuation. The technician wants all characters in the tally before the librarian filters the report.

## Objective

Write `character_counts(text)`. Lowercase the whole string with `lower()`, then return a dictionary mapping every character in that result to its frequency. Include digits, punctuation, spaces and line breaks. Return a fresh dictionary on each call.

## Concept

A histogram associates each different value with its frequency. If the next character already has a count, add one to that previous count. Otherwise start at one. Keeping the unfiltered histogram lets a later report choose which symbols to display.

## Hints

1. Create the dictionary inside the function.
2. Read the previous value with a default of zero.
3. Loop with `for ch in text.lower():` and set `counts[ch] = counts.get(ch, 0) + 1`.

## Starter: guided

```diff
-        counts[ch] = counts.get(ch, 0) + 1
+        # What was the count before this occurrence?
+        counts[ch] = 1
```

## Starter: standard

```python
def character_counts(text):
    counts = {}
    return counts
```

## Starter: challenge

```python

```

## Checks

```python
expect("Different symbols", lambda: get("character_counts")("A 7!"), {'a': 1, ' ': 1, '7': 1, '!': 1})
expect("Repeated cases", lambda: get("character_counts")("AaA"), {'a': 3})
```

## Hidden checks

```python
expect("Preserve layout", lambda: get("character_counts")("É\né\t"), {'é': 2, '\n': 1, '\t': 1})
expect("Start over", lambda: get("character_counts")(""), {})
```

## Solution

```python
def character_counts(text):
    counts = {}
    for ch in text.lower():
        counts[ch] = counts.get(ch, 0) + 1
    return counts
```

## Restored

The technician can measure both letter use and punctuation noise.
