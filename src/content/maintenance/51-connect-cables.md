---
id: maintenance-connect-cables
title: Cheapest cable splices
system: Priority board
symbol: equipment
scene: tests
skills: heaps
reviewSkill: heaps
prerequisite: urgent-repairs
---

## Briefing

Splicing cables of lengths `a` and `b` costs `a + b` minutes and creates one cable of length `a + b`. Each later splice involving that cable charges for its length again.

## Objective

Write `min_splice_time(lengths)`. Leave `lengths` unchanged. Return the minimum total minutes to connect all cables into one (`0` if there are 0 or 1 cables).

```python
min_splice_time([2, 4, 3])  # 14: splice 2+3=5 (5 min), then 5+4=9 (9 min) -> total 14
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Which cables should you pay for repeatedly? Try the example with the longest two cables first.
2. Make a heap from a copy of the lengths. Each round, remove the two shortest cables and put their combined length back.

## Starter

```python
```

## Checks

```python
expect("min_splice_time([2, 4, 3])", lambda: get("min_splice_time")([2, 4, 3]), 14)
expect("min_splice_time([1, 8, 3, 5])", lambda: get("min_splice_time")([1, 8, 3, 5]), 30)
```

## Hidden checks

```python
expect("empty list returns 0", lambda: get("min_splice_time")([]), 0)
expect("single cable returns 0", lambda: get("min_splice_time")([10]), 0)
orig = [4, 2, 3]
check("does not mutate caller's list", lambda: (get("min_splice_time")(orig), orig)[1] == [4, 2, 3])
```

## Solution

```python
import heapq


def min_splice_time(lengths):
    if len(lengths) <= 1:
        return 0
    heap = list(lengths)
    heapq.heapify(heap)
    total = 0
    while len(heap) > 1:
        combined = heapq.heappop(heap) + heapq.heappop(heap)
        total += combined
        heapq.heappush(heap, combined)
    return total
```

## Restored

The crew always splices the two shortest cables first, saving hours across the relay line.
