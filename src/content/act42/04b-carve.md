---
id: tunnel-carve
kind: code
language: python
title: Cut a seeded maze
system: Tunnel cutter
symbol: controller
scene: tests
skills: python-maze, graphs
---

## Briefing

The survey chief wants new rescue drills every day, with a way to reconstruct yesterday’s map exactly.

## Objective

Use the supplied helpers. Write `carve(rows, cols, seed)`. Return a passage dictionary containing all cells, connected in one tree by two-way side passages. Start at `(0, 0)`. Use a local `random.Random(seed)` to choose among unvisited neighbors and backtrack at dead ends. The same inputs must reproduce the same maze. Different seeds should produce varied layouts on a 5 by 6 grid. Dimensions are 1 to 8.

## Concept

Keep a stack for the current walk and a set for all visits. At the top cell, choose one unseen neighbor with `rng.choice(options)`, connect it and push it. If no new neighbor exists, pop the top to resume the previous cell. Never remove a room from the seen set. When the stack empties you have explored every branch and used exactly one passage per newly reached room.

## Hints

1. Create the dictionary before starting the walk.
2. Pop only when the current cell has no fresh candidate.
3. Make a two-way passage before moving to the next room.

## Starter: guided

```diff
-        connect(maze, here, dest)
+        # Can the team travel back through the newly cut opening?
+        maze[here].add(dest)
```

## Starter: standard

```python
import random


def neighbors(cell, rows, cols):
    r, c = cell
    choices = [(r-1, c), (r, c+1), (r+1, c), (r, c-1)]
    return [(i, j) for i, j in choices if 0 <= i < rows and 0 <= j < cols]


def blank(rows, cols):
    return {(r, c): set() for r in range(rows) for c in range(cols)}


def connect(maze, a, b):
    maze[a].add(b)
    maze[b].add(a)

def carve(rows, cols, seed):
    rng = random.Random(seed)
    maze = blank(rows, cols)
    return maze
```

## Starter: challenge

```python
import random


def neighbors(cell, rows, cols):
    r, c = cell
    choices = [(r-1, c), (r, c+1), (r+1, c), (r, c-1)]
    return [(i, j) for i, j in choices if 0 <= i < rows and 0 <= j < cols]


def blank(rows, cols):
    return {(r, c): set() for r in range(rows) for c in range(cols)}


def connect(maze, a, b):
    maze[a].add(b)
    maze[b].add(a)
```

## Checks

```python
def tree(m, rows, cols):
    cells = {(r, c) for r in range(rows) for c in range(cols)}
    if set(m) != cells or any(not isinstance(v, set) for v in m.values()):
        return False
    if sum(map(len, m.values())) != 2 * (len(cells) - 1):
        return False
    seen, stack = set(), [(0, 0)]
    while stack:
        a = stack.pop()
        if a in seen:
            continue
        seen.add(a)
        for b in m[a]:
            if b not in cells or a not in m[b] or abs(a[0]-b[0]) + abs(a[1]-b[1]) != 1:
                return False
            stack.append(b)
    return seen == cells
expect("One room", lambda: get("carve")(1, 1, 0), {(0, 0): set()})
check("Connected survey", lambda: tree(get("carve")(3, 4, 23), 3, 4), "Use 11 two-way passages to reach all 12 cells.")
check("Reproducible", lambda: get("carve")(3, 4, 5) == get("carve")(3, 4, 5))
```

## Hidden checks

```python
check("Narrow tunnels", lambda: tree(get("carve")(1, 5, 9), 1, 5) and tree(get("carve")(6, 1, 2), 6, 1))
maps = [get("carve")(5, 6, i) for i in range(5)]
check("Different drills", lambda: all(tree(m, 5, 6) for m in maps) and any(m != maps[0] for m in maps[1:]), "Use the seed to choose among valid candidates.")
```

## Solution

```python
import random


def neighbors(cell, rows, cols):
    r, c = cell
    choices = [(r-1, c), (r, c+1), (r+1, c), (r, c-1)]
    return [(i, j) for i, j in choices if 0 <= i < rows and 0 <= j < cols]


def blank(rows, cols):
    return {(r, c): set() for r in range(rows) for c in range(cols)}


def connect(maze, a, b):
    maze[a].add(b)
    maze[b].add(a)


def carve(rows, cols, seed):
    rng = random.Random(seed)
    maze = blank(rows, cols)
    stack = [(0, 0)]
    seen = {(0, 0)}
    while stack:
        here = stack[-1]
        options = [p for p in neighbors(here, rows, cols) if p not in seen]
        if not options:
            stack.pop()
            continue
        dest = rng.choice(options)
        connect(maze, here, dest)
        seen.add(dest)
        stack.append(dest)
    return maze
```

## Restored

A single seed now recreates an entire rescue drill.
