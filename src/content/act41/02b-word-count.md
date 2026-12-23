---
id: logbook-word-count
kind: code
language: python
title: Count words across pages
system: Document cart
symbol: equipment
scene: tests
skills: python-text, strings
---

## Briefing

The librarian estimates review time from the number of words. The scanner inserts tabs, blank lines and uneven spaces between entries.

## Objective

Write `word_count(text)`. Return the number of nonempty groups of characters separated by whitespace. Punctuation stays attached. The text `"east-west  17!"` has two words. Empty or whitespace-only documents have zero.

## Concept

Calling `text.split()` with no separator treats any run of whitespace as one boundary and ignores whitespace at the ends. With an explicit separator like `" "`, adjacent spaces produce empty fields and tabs no longer separate words. Count the items that the split produces.

## Hints

1. Try a file containing just two spaces.
2. Use the whitespace behavior built into split.
3. Return `len(text.split())`, with nothing inside the parentheses of `split`.

## Starter: guided

```diff
-    return len(text.split())
+    # What happens when two spaces touch?
+    return len(text.split(" "))
```

## Starter: standard

```python
def word_count(text):
    return 0
```

## Starter: challenge

```python

```

## Checks

```python
expect("One space", lambda: get("word_count")("east west"), 2)
expect("Uneven spacing", lambda: get("word_count")("  east\twest\n\nsouth "), 3)
```

## Hidden checks

```python
expect("Empty", lambda: get("word_count")(""), 0)
expect("Hyphens and numbers", lambda: get("word_count")("east-west  17!"), 2)
expect("Only spaces", lambda: get("word_count")(" \t\n"), 0)
```

## Solution

```python
def word_count(text):
    return len(text.split())
```

## Restored

The reading estimate no longer grows when the scanner inserts blank lines.
