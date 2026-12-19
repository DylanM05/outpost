---
id: repair-the-planner
title: Repair the cargo planner
system: Cargo planning
symbol: controller
scene: tests
skills: dynamic-programming, complexity
---

## Briefing

The supply depot had unlimited canisters of each size. The drone now carries a specific list of canisters. The old planner thinks it can fill a six-litre tank with a single two-litre canister.

## Objective

Repair `can_fill(target, sizes)`. Return whether the positive canister sizes can add up to exactly `target` litres. Use each list entry at most once. Two entries of the same size are two separate canisters. Keep the one-dimensional table.

```python
can_fill(6, [2])        # False
can_fill(6, [3, 3])     # True
can_fill(0, [])         # True
```

## Concept

`possible[t]` records whether the canisters seen so far can fill exactly `t` litres. Trace one two-litre canister through an ascending pass. Writing `possible[2]` makes the same pass think four litres are possible. A descending pass reads each smaller total before the current canister can change it.

## Hints

1. Start with only zero litres reachable.
2. Keep a total reachable if it was already possible or if adding this canister reaches it.
3. Count down from `target` through `size`, including both ends.

## Starter: guided

```diff
-        for total in range(target, size - 1, -1):
+        # Can this pass read a value it just wrote?
+        for total in range(size, target + 1):
```

## Starter: standard

```python
def can_fill(target, sizes):
    possible = [True] + [False] * target
    for size in sizes:
        for total in range(size, target + 1):
            possible[total] = possible[total] or possible[total - size]
    return possible[target]
```

## Starter: challenge

```python

```

## Checks

```python
expect("one canister cannot fill the tank three times", lambda: get("can_fill")(6, [2]), False)
expect("equal sizes are separate canisters", lambda: get("can_fill")(6, [3, 3]), True)
expect("mix sizes", lambda: get("can_fill")(7, [2, 5, 9]), True)
```

## Hidden checks

```python
expect("empty tank", lambda: get("can_fill")(0, []), True)
expect("enough volume but no exact fit", lambda: get("can_fill")(9, [3, 4, 7]), False)
expect("a later canister cannot erase an earlier fit", lambda: get("can_fill")(8, [8, 3]), True)
```

## Solution

```python
def can_fill(target, sizes):
    possible = [True] + [False] * target
    for size in sizes:
        for total in range(target, size - 1, -1):
            possible[total] = possible[total] or possible[total - size]
    return possible[target]
```

## Restored

The planner counts each canister once. The deep survey will need the same rule when it chooses the most valuable cargo.
