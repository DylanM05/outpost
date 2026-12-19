---
id: prove-the-snow-line
title: Prove the snow line
system: Map archive
symbol: equipment
scene: tests
skills: testing, searching
---

## Briefing

A crew has marked a route that stays below the snow line all day. The map still needs to give the drone the right answer.

## Objective

Test `first_at_least(heights, limit)`. The heights are in order from lowest to highest. Expect the position of the first height at or above the limit, or the length of the list if none reach it.

Catch three broken versions. **Run** tries the first one. **Submit** tries all three.

## Concept

A bug can hide at the **edge** of a list. Try a route that starts in snow and one that never reaches it. The first position is `0`. For two markers, the position just past the end is `2`.

Repeated heights can hide a mistake too. If two markers sit right on the snow line, which one should the drone use?

## Setup

```text
python-tests
```

## Subject

```python
def first_at_least(heights, limit):
    low = 0
    high = len(heights)
    while low < high:
        mid = (low + high) // 2
        if heights[mid] < limit:
            low = mid + 1
        else:
            high = mid
    return low
```

## Hints

1. Try `assert first_at_least([200, 900], 1500) == 2`. Both markers are below the limit.
2. Put the limit in the list twice. In `[200, 900, 1500, 1500]`, the first `1500` is at position `2`.
3. If the first height already meets the limit, the answer is `0`.

## Starter: guided

```python
assert first_at_least([200, 900, 1500], 800) == 1
# Test every height below the limit.
# Test the limit when it repeats.
# Test the first position.
```

## Starter: standard

```python
# Test every height below the limit.
# Test the limit when it repeats.
# Test the first position.
```

## Starter: challenge

```python
```

## Checks

```python
caught(1, "high = len(heights)", "high = len(heights) - 1", "Version 1 is wrong when every height is below the limit.")
```

## Hidden checks

```python
caught(2, "if heights[mid] < limit:", "if heights[mid] <= limit:", "Version 2 is wrong when the limit appears more than once.")
caught(3, "low = 0", "low = 1", "Version 3 never answers 0. What if the first height already meets the limit?")
```

## Solution

```python
assert first_at_least([200, 900], 1500) == 2
assert first_at_least([200, 900, 1500, 1500, 2100], 1500) == 2
assert first_at_least([1500, 2100], 100) == 0
```

## Restored

The drone stays on its warm-weather settings for the whole low route.
