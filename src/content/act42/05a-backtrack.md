---
id: tunnel-backtrack
kind: code
language: python
title: Backtrack from a dead end
system: Search lantern
symbol: equipment
scene: tests
skills: python-maze, recursion
---

## Briefing

The first branch leads to a sealed shaft. The route should show only the walk that actually reached the exit.

## Objective

Write recursive `solve(maze, here, goal, seen)`. Return a list from here to goal including both endpoints. Return an empty list for an already visited cell or if no route exists. Mark every new cell in the supplied seen set. Follow only the linked cells in `sorted(maze[here])` order. Call solve itself to explore a neighbor. Never alter the maze. The maps have at most 48 rooms.

## Concept

Each call asks whether a route exists from one cell. A visited cell gives an immediate failure. The goal gives a one-cell success. Otherwise ask each neighbor for a route. When a branch returns an empty list, try the next branch. Only prepend your own cell to a successful route. The visited set is shared across attempts and the result contains only the winning path.

## Hints

1. Test for a previous visit before descending.
2. If the first neighbor fails, the loop still has work to do.
3. Return an empty list only after all candidate branches fail.

## Starter: guided

```diff
-            return [here] + tail
+            # Which room should begin the successful path?
+            return tail
```

## Starter: standard

```python
def solve(maze, here, goal, seen):
    if here == goal:
        return [here]
    return []
```

## Starter: challenge

```python

```

## Checks

```python
a, b, c, d = (0,0), (0,1), (1,0), (1,1)
maze = {a: {b, c}, b: {a}, c: {a, d}, d: {c}}
expect("Already there", lambda: get("solve")(maze, d, d, set()), [d])
expect_recursive("Skip the dead end", "solve", (maze, a, d, set()), [a, c, d])
```

## Hidden checks

```python
seen = {c}
expect("Blocked path", lambda: get("solve")(maze, a, d, seen), [])
check("Visited branch", lambda: a in seen and b in seen and c in seen)
expect("Previously visited goal", lambda: get("solve")(maze, d, d, {d}), [])
loop = {a: {b,c}, b: {a,d}, c: {a,d}, d: {b,c}}
expect("Ordered exploration", lambda: get("solve")(loop, a, d, set()), [a,b,d])
check("Unchanged passages", lambda: loop[a] == {b,c} and loop[d] == {b,c})
```

## Solution

```python
def solve(maze, here, goal, seen):
    if here in seen:
        return []
    seen.add(here)
    if here == goal:
        return [here]
    for other in sorted(maze[here]):
        tail = solve(maze, other, goal, seen)
        if tail:
            return [here] + tail
    return []
```

## Restored

The route leaves the sealed shaft off the rescue chart.
