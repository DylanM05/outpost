---
id: tunnel-connect
kind: code
language: python
title: Open a two-way passage
system: Passage ledger
symbol: instrument
scene: tests
skills: python-maze, graphs
---

## Briefing

The cutters can move east through a new opening. The rescue team needs to travel west through the same opening on the return trip.

## Objective

Write `connect(maze, a, b)`. The dictionary maps cells to sets of connected cells. Add a passage in both directions between the two existing adjacent cells a and b. Change the original dictionary in place. Opening the same passage twice should have no additional effect.

## Concept

A corridor is an undirected edge. Store the destination in the starting cell’s set and the starting cell in the destination’s set. Sets keep at most one copy of any item. Calling `add` preserves every connection already in that set.

## Hints

1. Add b to the set stored under a.
2. Record the way back from b as well.

## Starter: guided

```diff
-    maze[b].add(a)
+    # Which room still has no way back?
+    maze[a].add(b)
```

## Starter: standard

```python
def connect(maze, a, b):
    pass
```

## Starter: challenge

```python

```

## Checks

```python
a, b = (0, 0), (0, 1)
maze = {a: set(), b: set()}
get("connect")(maze, a, b)
check("Outward trip", lambda: maze[a] == {b})
check("Return trip", lambda: maze[b] == {a})
```

## Hidden checks

```python
c = (1, 0)
maze[c] = {a}
maze[a].add(c)
get("connect")(maze, b, a)
get("connect")(maze, b, a)
check("Keep existing exits", lambda: maze == {a: {b, c}, b: {a}, c: {a}})
```

## Solution

```python
def connect(maze, a, b):
    maze[a].add(b)
    maze[b].add(a)
```

## Restored

The crew can return through every opening it cuts.
