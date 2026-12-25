---
id: maintenance-snow-above-lowest
title: Speed up the snow chart
system: Survey desk
symbol: controller
scene: tests
skills: complexity
reviewSkill: complexity
prerequisite: biggest-climb
---

## Briefing

The snow chart draws at once for a day of readings. For a whole winter it takes so long that people walk away.

## Objective

Make `snow_above_lowest(depths)` faster without changing its answers. It returns a list with how far each depth is above the lowest depth in the whole list, in the same order. An empty list gives an empty list.

```python
snow_above_lowest([30, 12, 20])  # [18, 0, 8]
```

Your code may read at most three depths for every depth in the list. The hidden test uses 2,000 depths, so it allows 6,000 reads.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. For ten depths, how many times does this code work out the lowest one?
2. `min(depths)` reads the whole list, and it sits inside the loop. Its answer is the same on every pass.
3. Work out `lowest` once, before the loop. Handle the empty list first, because `min([])` raises an error.

## Starter

```python
def snow_above_lowest(depths):
    heights = []
    for depth in depths:
        heights.append(depth - min(depths))
    return heights


print(snow_above_lowest([30, 12, 20]))
```

## Checks

```python
HINT = "Work out the lowest depth once, not once for every depth."
expect("snow_above_lowest([30, 12, 20])", lambda: get("snow_above_lowest")([30, 12, 20]), [18, 0, 8])
expect("No depths", lambda: get("snow_above_lowest")([]), [])
week = tracked([9, 4, 7, 12, 5, 8, 6])
expect_within("snow_above_lowest(7 depths)", lambda: get("snow_above_lowest")(week), [5, 0, 3, 8, 1, 4, 2], week, 21, HINT)
```

## Hidden checks

```python
plain = [40 + (i * 37) % 101 for i in range(2000)]
expected = [depth - 40 for depth in plain]
winter = tracked(plain)
expect_within("snow_above_lowest(2,000 depths)", lambda: get("snow_above_lowest")(winter), expected, winter, 6000, HINT)
expect("Below zero", lambda: get("snow_above_lowest")([-3, -8, 0]), [5, 0, 8])
```

## Solution

```python
def snow_above_lowest(depths):
    if len(depths) == 0:
        return []
    lowest = min(depths)
    heights = []
    for depth in depths:
        heights.append(depth - lowest)
    return heights
```

## Restored

The winter chart draws before anyone reaches for their coffee.
