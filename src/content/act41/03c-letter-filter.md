---
id: logbook-letter-filter
kind: code
language: python
title: Select printable letter rows
system: Letter case
symbol: instrument
scene: tests
skills: python-text, dictionaries
---

## Briefing

The equipment order needs letters only. Keep the original histogram intact so the technician can still inspect punctuation.

## Objective

Write `letter_rows(counts)`. The keys are single characters. Return a list of `(character, count)` tuples for alphabetic characters in the dictionary’s insertion order. Include accented and non-Latin letters. Leave the dictionary unchanged.

## Concept

Dictionary `items()` yields key and value together. Unpack the pair inside the loop. The string method `isalpha()` recognizes letters from many writing systems. It rejects punctuation, whitespace and digits. A separate list gives the next stage a sortable collection.

## Hints

1. Loop over both character and count.
2. A digit passes `isalnum()` but has no place on the order.
3. Inside `for char, count in counts.items():`, append `(char, count)` when `char.isalpha()` is true.

## Starter: guided

```diff
-        if char.isalpha():
+        # Should a digit appear in the letter case?
+        if char.isalnum():
```

## Starter: standard

```python
def letter_rows(counts):
    rows = []
    return rows
```

## Starter: challenge

```python

```

## Checks

```python
expect("Letters and punctuation", lambda: get("letter_rows")({"é": 3, "!": 8, "a": 5}), [('é', 3), ('a', 5)])
expect("Reject digits", lambda: get("letter_rows")({"4": 9, "z": 1}), [('z', 1)])
```

## Hidden checks

```python
counts = {"水": 4, " ": 7, "b": 2}
expect("Different scripts", lambda: get("letter_rows")(counts), [("水", 4), ("b", 2)])
check("Preserve counts", lambda: counts == {"水": 4, " ": 7, "b": 2})
expect("Nothing to order", lambda: get("letter_rows")({}), [])
```

## Solution

```python
def letter_rows(counts):
    rows = []
    for char, count in counts.items():
        if char.isalpha():
            rows.append((char, count))
    return rows
```

## Restored

The letter cabinet order keeps every alphabet represented in the notes.
