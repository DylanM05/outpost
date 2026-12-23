---
id: logbook-character-trace
kind: predict
language: python
title: Trace a tally by hand
system: Letter case
symbol: instrument
scene: console
skills: python-text, dictionaries, reading-code
---

## Briefing

The archivist wants a list of letters for the replacement type cabinet. A short caption makes it easy to check the counts by hand.

## Objective

Tally each character after lowercasing. What does the final lookup do for an absent letter? Type each line exactly as it prints.

## Concept

Iterating over a Python string visits one character at a time. The lowercased text groups different capitalizations together. A dictionary can store a running count per character. `counts.get(key, 0)` returns zero for a new key without changing the dictionary. The assignment stores the updated value.

## Hints

1. The two R characters become the same key.
2. The second line uses a default for an absent letter.
3. The first `print` shows two counts separated by a space: one for `r`, then one for `!`.

## Program

```python
counts = {}
for char in "Rar!".lower():
    counts[char] = counts.get(char, 0) + 1

print(counts["r"], counts["!"])
print(counts.get("t", 0))
```

## Output

```text
2 1
0
```

## Restored

The archivist can reconcile the tally with the original caption.
