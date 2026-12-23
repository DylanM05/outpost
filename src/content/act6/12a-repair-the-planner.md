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

## Explain

With one two-litre canister, why does the ascending loop `for total in range(size, target + 1)` say six litres is possible?

Model answer: The ascending pass sets `possible[2]`, then reads it at total `4` and sets that, then reads `possible[4]` at total `6`. One canister gets used three times in the same pass. Counting down reads each smaller total before this canister can change it.

1. (correct) It reads `possible[2]` after this same canister set it, then builds `4` and `6` from it.
2. The table starts with every total marked possible.
   Why not: Only `possible[0]` starts `True`. Every other total starts `False`.
3. `range(size, target + 1)` runs past the end of the table.
   Why not: `range` stops before its end value, so the last total it visits is `target`, which is in the table.
4. The planner sorts the sizes first, which turns each size into an unlimited supply.
   Why not: The code never sorts. The order of totals inside one pass causes the reuse.
