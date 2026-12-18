---
id: prove-the-panel-count
title: Prove the panel count
system: Solar array
symbol: equipment
scene: tests
skills: testing, lists, loops
---

## Briefing

The crew can carry only so many spares up the ridge. A missed panel means a second trip.

## Objective

Write `assert` lines for `count_dead`. Each row lists panel outputs in watts. The answer should count every `0` in every row.

**Run** tries your tests on the working code. This time, press **Submit** to see whether they also catch one hidden broken version.

## Concept

A test with one row tells you whether the function can count within a row. It tells you nothing about what happens when the next row starts. Think of a grid where skipping a row would change the answer.

## Setup

```text
python-tests
```

## Subject

```python
def count_dead(array):
    dead = 0
    for row in array:
        for panel in row:
            if panel == 0:
                dead += 1
    return dead
```

## Hints

1. Use a grid with two rows.
2. Put a `0` in the second row.
3. `assert count_dead([[40, 0], [0, 0]]) == 3`.

## Starter

```python
assert count_dead([[40, 0, 38]]) == 1
# Try a second row too.
```

## Starter: standard

```python
# Try a second row too.
```

## Starter: challenge

```python
```

## Checks

```python
# The built-in checks run first; broken versions are hidden.
```

## Hidden checks

```python
caught(1, "                dead += 1\n    return dead", "                dead += 1\n        return dead", "Version 1 stops early. Do any of your tests have a dead panel after the first row?")
```

## Solution

```python
assert count_dead([[40, 0, 38]]) == 1
assert count_dead([[40, 0], [0, 0]]) == 3
assert count_dead([[40, 41], [42, 43]]) == 0
```

## Restored

The report includes the back row. The crew packs enough spares for a single trip.
