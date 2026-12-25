---
id: inspect-the-pump-log
title: Inspect the pump log
system: Reservoir
symbol: equipment
scene: tests
skills: loops, debugging, reading-code
inspect: stated
---

## Briefing

The pump ran three times this morning. The tank gained 120 liters, but the log shows only 50.

## Objective

`total_flow(readings)` should return the sum of all the readings. For `[30, 40, 50]` it should return `120`. With no readings it should return `0`.

## Concept

Trace the loop with a pencil. After the first reading, the running total should be 30. After the second, it should be 70. Watch what happens to the first 30 when the second pass begins.

Sometimes a repair means moving a line. Flag the line you want to move. Once the editor opens, you can move it and adjust its spaces.

## Hints

1. Compare what **Run** prints with the last reading in the list.
2. Which line should run just once, before the first reading?
3. Move line 3, `total = 0`, above line 2. Line up `total` with `for`.

## Starter

```python
def total_flow(readings):
    for reading in readings:
        total = 0
        total += reading
    return total


print(total_flow([30, 40, 50]))
```

## Faults

```text
2-3: The total starts again at 0 on every reading, so only the last one counts.
```

## Checks

```python
expect("three readings", lambda: get("total_flow")([30, 40, 50]), 120)
expect("two readings", lambda: get("total_flow")([5, 7]), 12)
```

## Hidden checks

```python
expect("no readings", lambda: get("total_flow")([]), 0)
expect("one reading", lambda: get("total_flow")([17]), 17)
```

## Solution

```python
def total_flow(readings):
    total = 0
    for reading in readings:
        total += reading
    return total


print(total_flow([30, 40, 50]))
```

## Restored

The tank gauge and the pump log agree on all 120 liters.
