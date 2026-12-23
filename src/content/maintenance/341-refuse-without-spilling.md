---
id: maintenance-refuse-without-spilling
title: Stop the lost fuel
system: Battery locker
symbol: controller
scene: tests
skills: errors
reviewSkill: errors
prerequisite: refuse-bad-orders
---

## Briefing

Yesterday a fuel transfer was refused because the second tank was too full. The fuel left the first tank anyway, and now 30 liters are missing from the books.

## Objective

Fix `transfer(tanks, source, target, liters)`. `tanks` is a dictionary of tank names and the liters in each. Every tank holds up to 100 liters. The function moves `liters` from the `source` tank to the `target` tank by changing `tanks`.

- Raise `ValueError` if the source has less than `liters`.
- Raise `ValueError` if the target would go over 100 liters.
- A refused transfer must leave every tank as it was.

Emptying the source or filling the target to exactly 100 is allowed. The source and target are always two different tanks in the dictionary. The error messages can say anything.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Follow a transfer that the second check refuses. Which line has already run by then?
2. `raise` stops the function, but it doesn't undo earlier changes.
3. Do both checks first. Change the two tanks only after both have passed.

## Starter

```python
def transfer(tanks, source, target, liters):
    if liters > tanks[source]:
        raise ValueError("not enough fuel in the source tank")
    tanks[source] -= liters
    if tanks[target] + liters > 100:
        raise ValueError("the target tank would overflow")
    tanks[target] += liters
```

## Checks

```python
def attempt(tanks, source, target, liters):
    try:
        get("transfer")(tanks, source, target, liters)
    except ValueError:
        return ("refused", tanks)
    return ("moved", tanks)


expect("Move 20 liters", lambda: attempt({"north": 50, "south": 10}, "north", "south", 20), ("moved", {"north": 30, "south": 30}))
expect("An overfull target changes nothing", lambda: attempt({"north": 50, "south": 90}, "north", "south", 30), ("refused", {"north": 50, "south": 90}))
```

## Hidden checks

```python
expect("An empty source changes nothing", lambda: attempt({"north": 5, "south": 90}, "north", "south", 6), ("refused", {"north": 5, "south": 90}))
expect("Exact limits are allowed", lambda: attempt({"north": 40, "south": 60, "spare": 1}, "north", "south", 40), ("moved", {"north": 0, "south": 100, "spare": 1}))
```

## Solution

```python
def transfer(tanks, source, target, liters):
    if liters > tanks[source]:
        raise ValueError("not enough fuel in the source tank")
    if tanks[target] + liters > 100:
        raise ValueError("the target tank would overflow")
    tanks[source] -= liters
    tanks[target] += liters
```

## Restored

A refused transfer now leaves the books alone. The 30 missing liters turn up as soon as the old entry is corrected.
