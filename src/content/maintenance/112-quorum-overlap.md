---
id: maintenance-quorum-overlap
title: Verify strong quorum parameters
system: Quorum vault
symbol: equipment
scene: tests
skills: distributed-systems
reviewSkill: distributed-systems
prerequisite: vector-clocks
---

## Briefing

The station replicates each record across several nodes. If a read can contact a set of nodes that missed the last write, it may return stale data.

## Objective

Write `is_strong_quorum(n, w, r)`. There are `n` replicas. A write reaches any `w` of them and a read contacts any `r`. Return `True` only if every possible read shares at least one replica with every possible write. Return `False` if any count is below one or either quorum exceeds the replica count.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. After choosing the write replicas, how many remain for a read that avoids all of them?

## Starter

```python
```

## Checks

```python
expect("N=3 W=2 R=2 is strong", lambda: get("is_strong_quorum")(3, 2, 2), True)
expect("N=4 W=2 R=2 is NOT strong", lambda: get("is_strong_quorum")(4, 2, 2), False)
expect("N=5 W=5 R=1 is strong", lambda: get("is_strong_quorum")(5, 5, 1), True)
```

## Hidden checks

```python
expect("W exceeding N is invalid", lambda: get("is_strong_quorum")(3, 4, 1), False)
expect("R=0 is invalid", lambda: get("is_strong_quorum")(3, 3, 0), False)
expect("N=1 W=1 R=1 is strong", lambda: get("is_strong_quorum")(1, 1, 1), True)
```

## Solution

```python
def is_strong_quorum(n, w, r):
    return n >= 1 and 1 <= w <= n and 1 <= r <= n and (w + r) > n
```

## Restored

Misconfigured quorum triples are caught before a cluster can serve stale reads.
