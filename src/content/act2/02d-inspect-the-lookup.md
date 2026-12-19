---
id: inspect-the-lookup
title: Inspect the lookup
system: Map archive
symbol: equipment
scene: tests
skills: searching, debugging, reading-code
inspect: stated
---

## Briefing

A surveyor can see marker 5 on a short map sheet. The archive search says it is missing.

## Objective

`find_marker(codes, target)` searches a list of distinct codes sorted from smallest to largest. Return the position of the target, starting at 0, or `-1` if absent. For `[5]` and target `5`, return `0`.

## Concept

To check where a search stops, try the smallest list that can contain the target. With one code, both ends of the search point at position 0. Trace the first comparison before the loop reads a code.

## Hints

1. Does **Run** give the same answer as a search by hand?
2. When `low` and `high` are equal, how many positions are left to check?
3. On line 4, use `while low <= high:` to include the last position.

## Starter

```python
def find_marker(codes, target):
    low = 0
    high = len(codes) - 1
    while low < high:
        mid = (low + high) // 2
        value = codes[mid]
        if value == target:
            return mid
        if value < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1


print(find_marker([5], 5))
```

## Faults

```text
4: With <, a one-item range is never checked, so find_marker([5], 5) returns -1.
```

## Checks

```python
expect("one code", lambda: get("find_marker")([5], 5), 0)
expect("last item", lambda: get("find_marker")([1, 3, 5, 7], 7), 3)
```

## Hidden checks

```python
expect("empty archive", lambda: get("find_marker")([], 5), -1)
expect("missing code", lambda: get("find_marker")([1, 3, 5], 4), -1)
expect("first code", lambda: get("find_marker")([1, 3, 5], 1), 0)
```

## Solution

```python
def find_marker(codes, target):
    low = 0
    high = len(codes) - 1
    while low <= high:
        mid = (low + high) // 2
        value = codes[mid]
        if value == target:
            return mid
        if value < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1


print(find_marker([5], 5))
```

## Restored

The archive locates marker 5 even on a sheet with just one entry.
