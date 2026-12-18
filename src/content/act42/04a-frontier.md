---
id: tunnel-frontier
kind: code
language: python
title: Choose unvisited neighbors
system: Tunnel cutter
symbol: controller
scene: tests
skills: python-maze, sets
---

## Briefing

The cutter must keep a tree of passages so the survey team has one clear route to each room.

## Objective

Write `fresh(options, seen)`. Given a list of adjacent cells and a set of previously visited cells, return a new list of the unvisited options in their original order. Leave both inputs unchanged.

## Concept

Connecting a visited room to a new one extends a tree. Connecting two already visited rooms might create a cycle. Filtering the candidates first lets a random choice pick only a valid next room. Preserve the list order so the same random seed gives the same result on another run.

## Hints

1. Ask whether each option is already in seen.
2. An empty seen set allows every option.

## Starter: guided

```diff
-    return [cell for cell in options if cell not in seen]
+    # Which cells still need a first visit?
+    return [cell for cell in options if cell in seen]
```

## Starter: standard

```python
def fresh(options, seen):
    return []
```

## Starter: challenge

```python

```

## Checks

```python
expect("No openings", lambda: get("fresh")([], set()), [])
expect("Skip the entrance", lambda: get("fresh")([(0, 0), (1, 1)], {(0, 0)}), [(1, 1)])
```

## Hidden checks

```python
options = [(1, 0), (0, 1), (2, 1)]
seen = {(0, 1)}
expect("Compass order", lambda: get("fresh")(options, seen), [(1, 0), (2, 1)])
check("Inputs intact", lambda: seen == {(0, 1)} and options == [(1, 0), (0, 1), (2, 1)])
```

## Solution

```python
def fresh(options, seen):
    return [cell for cell in options if cell not in seen]
```

## Restored

Only untouched rooms appear on the cutter’s choice list.
