---
id: inspect-the-return-route
title: Inspect the return route
system: Drone pad
symbol: equipment
scene: tests
skills: loops, conditionals, debugging
inspect: stated
---

## Briefing

A drone is nearly out of power, but the pad says the whole fleet can stay out.

## Objective

`first_low_battery(levels, limit)` should return the position of the first battery **below** the limit. Positions start at 0. For `[90, 80, 20]` and a limit of `50`, return `2`. Return `-1` if none is low, even when the list is empty.

## Concept

A search can end as soon as it finds a match. When can it say there are no matches? Follow the first pass of the loop. Check which line Python reaches when the first battery is healthy.

## Hints

1. With 90 in position 0, which position should the loop check next?
2. A `return` ends the whole function. Look at the spaces before each `return`.
3. Move line 5, `return -1`, four spaces left so it lines up with `for`.

## Starter

```python
def first_low_battery(levels, limit):
    for i in range(len(levels)):
        if levels[i] < limit:
            return i
        return -1


print(first_low_battery([90, 80, 20], 50))
```

## Faults

```text
5: return -1 is inside the loop, so it gives up after checking only the first drone.
```

## Checks

```python
expect("low drone at index 2", lambda: get("first_low_battery")([90, 80, 20], 50), 2)
expect("first drone", lambda: get("first_low_battery")([20, 80], 50), 0)
```

## Hidden checks

```python
expect("at the limit", lambda: get("first_low_battery")([50, 80], 50), -1)
expect("no drones", lambda: get("first_low_battery")([], 50), -1)
expect("first of two low batteries", lambda: get("first_low_battery")([50, 20, 10], 50), 1)
```

## Solution

```python
def first_low_battery(levels, limit):
    for i in range(len(levels)):
        if levels[i] < limit:
            return i
    return -1


print(first_low_battery([90, 80, 20], 50))
```

## Restored

The pad calls the third drone home while the other two finish their flights.
