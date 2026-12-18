---
id: tunnel-neighbors
kind: code
language: python
title: Survey adjacent rock
system: Passage ledger
symbol: instrument
scene: tests
skills: python-maze, graphs
---

## Briefing

The cutter can only move between tiles that share a side. An invalid move would put the operator outside the survey.

## Objective

Write `neighbors(cell, rows, cols)`. Return all in-bounds adjacent cells as a list of `(row, column)` tuples in north, east, south, west order, skipping directions outside the grid. Dimensions are positive. The starting cell is valid.

## Concept

A grid is a graph in which movement rules determine the possible edges. Move one step on just one axis to reach a side neighbor. Validate the resulting coordinates before indexing any list. In Python, a negative index could silently point to the far side.

## Hints

1. Generate the four candidates in compass order.
2. Both coordinates may be zero. Both must be strictly below their dimension.

## Starter: guided

```diff
-    return [(i, j) for i, j in choices if 0 <= i < rows and 0 <= j < cols]
+    # Can the cutter enter the first row?
+    return [(i, j) for i, j in choices if 0 < i < rows and 0 <= j < cols]
```

## Starter: standard

```python
def neighbors(cell, rows, cols):
    r, c = cell
    return []
```

## Starter: challenge

```python

```

## Checks

```python
expect("Interior", lambda: get("neighbors")((2, 2), 5, 5), [(1, 2), (2, 3), (3, 2), (2, 1)])
expect("Corner", lambda: get("neighbors")((0, 0), 2, 3), [(0, 1), (1, 0)])
```

## Hidden checks

```python
expect("One tile", lambda: get("neighbors")((0, 0), 1, 1), [])
expect("Long row", lambda: get("neighbors")((0, 2), 1, 4), [(0, 3), (0, 1)])
```

## Solution

```python
def neighbors(cell, rows, cols):
    r, c = cell
    choices = [(r-1, c), (r, c+1), (r+1, c), (r, c-1)]
    return [(i, j) for i, j in choices if 0 <= i < rows and 0 <= j < cols]
```

## Restored

The cutter stops at all four survey boundaries.
