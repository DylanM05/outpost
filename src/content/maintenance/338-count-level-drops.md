---
id: maintenance-count-level-drops
title: Repair the tank watch
system: Weather sensors
symbol: instrument
scene: tests
skills: debugging
reviewSkill: debugging
prerequisite: cold-snap
---

## Briefing

The tank watch counts how often the water level falls. Since the last edit it crashes every time it runs.

## Objective

Fix `count_drops(levels)`. Return how many times a level is lower than the one just before it. Equal levels are not a drop. A list with fewer than two levels has `0` drops.

```python
count_drops([50, 48, 48, 51, 40])  # 2
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Run the program and read the last line of the traceback. Which list position does it ask for on the final pass?
2. Every pass looks at two positions, `i` and `i + 1`. The last position has no next one.
3. Stop one position earlier with `range(len(levels) - 1)`.

## Starter

```python
def count_drops(levels):
    drops = 0
    for i in range(len(levels)):
        if levels[i + 1] < levels[i]:
            drops += 1
    return drops


print(count_drops([50, 48, 48, 51, 40]))
```

## Checks

```python
expect("count_drops([50, 48, 48, 51, 40])", lambda: get("count_drops")([50, 48, 48, 51, 40]), 2)
expect("count_drops([10, 20, 30])", lambda: get("count_drops")([10, 20, 30]), 0)
```

## Hidden checks

```python
expect("The first pair counts", lambda: get("count_drops")([9, 4, 5]), 1)
expect("Every pair falls", lambda: get("count_drops")([5, 3, 0, -2]), 3)
expect("One level", lambda: get("count_drops")([7]), 0)
expect("No levels", lambda: get("count_drops")([]), 0)
```

## Solution

```python
def count_drops(levels):
    drops = 0
    for i in range(len(levels) - 1):
        if levels[i + 1] < levels[i]:
            drops += 1
    return drops
```

## Restored

The tank watch runs through the night again, and its count matches the marks on the tank wall.
