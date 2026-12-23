---
id: wind-clock
kind: code
language: python
title: Make the clock explicit
system: Anemometer rack
symbol: instrument
scene: tests
skills: functional
---

## Briefing

A replay yesterday called the system clock and printed today’s warning. Move time and output outside the decision so a replay can reproduce the same result.

## Objective

Write `stale(last, now, limit)`. All arguments are integers in seconds and now is at least last. Return True when the elapsed time is at least the limit. Return False otherwise. Use only the arguments. Do not print or read a clock.

## Concept

Code that reads the clock depends on an input you cannot see in its signature. Take the reading once in the outer program. Pass that value to a small decision function that can be tested with invented times. Return the decision so another caller can display, store or ignore it.

## Hints

1. Subtract the last sample time from the supplied current time.
2. At the exact deadline the sample becomes stale.

## Starter: guided

```diff
-    return now - last >= limit
+    # When does a reading expire?
+    return now - last > limit
```

## Starter: standard

```python
def stale(last, now, limit):
    age = now - last
```

## Starter: challenge

```python

```

## Checks

```python
expect("Fresh sample", lambda: get("stale")(40,42,3), False)
expect("Deadline", lambda: get("stale")(40,43,3), True)
```

## Hidden checks

```python
expect("Zero grace period", lambda: get("stale")(8,8,0), True)
expect("Expired", lambda: get("stale")(4,100,5), True)
check("No clock or console access", lambda: not uses("import","print","input"), "Work from the three arguments. Nothing needs importing or printing.")
```

## Solution

```python
def stale(last, now, limit):
    return now - last >= limit
```

## Restored

The same readings and times now replay the same decision.
