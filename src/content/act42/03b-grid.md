---
id: tunnel-grid
kind: code
language: python
title: Store every room separately
system: Passage ledger
symbol: instrument
scene: tests
skills: python-maze, dictionaries
---

## Briefing

Each surveyed tile has a page in the passage ledger. A newly surveyed tile has no passage to any neighbor.

## Objective

Write `blank(rows, cols)`. Return a dictionary with every zero-based `(row, column)` cell as a key and an independent empty set for each value. A zero dimension gives an empty dictionary.

## Concept

In an adjacency map the value for a cell contains its connected neighbors. A dictionary comprehension works like a list comprehension with a key and a value: `{n: [] for n in names}`. It evaluates its value expression once for each key. Writing `set()` there creates separate mutable containers. Reusing a single set would make opening one passage affect every room.

## Hints

1. Generate the full rectangle with nested loops.
2. Construct an empty set inside the loop that creates a key.

## Starter: guided

```diff
-    return {(r, c): set() for r in range(rows) for c in range(cols)}
+    # How many separate sets does this create?
+    return dict.fromkeys(((r, c) for r in range(rows) for c in range(cols)), set())
```

## Starter: standard

```python
def blank(rows, cols):
    rooms = {}
    return rooms
```

## Starter: challenge

```python

```

## Checks

```python
m = get("blank")(2, 2)
check("All four rooms", lambda: m == {(0,0): set(), (0,1): set(), (1,0): set(), (1,1): set()})
m[(0,0)].add((0,1))
check("Independent pages", lambda: not m[(1,1)], "Changing one set must leave its neighbor alone.")
```

## Hidden checks

```python
m = get("blank")(2, 3)
check("Rectangle", lambda: len(m) == 6 and (1, 2) in m and len({id(v) for v in m.values()}) == 6)
expect("No rows", lambda: get("blank")(0, 4), {})
```

## Solution

```python
def blank(rows, cols):
    return {(r, c): set() for r in range(rows) for c in range(cols)}
```

## Restored

Opening a passage now changes only the chosen pages.
