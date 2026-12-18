---
id: wind-closure
kind: code
language: python
title: Track a tower peak
system: Threshold dial
symbol: equipment
scene: tests
skills: functional, python-wrappers
---

## Briefing

Two adjacent towers share a program but must never share a peak reading. Each starts with its own baseline.

## Objective

Write `peak_meter(baseline)`. Return a callable that accepts one reading and returns the highest value seen so far, including the baseline. Give every returned meter independent state.

## Concept

A closure keeps references to variables in its enclosing scope. To reassign one of those variables inside the nested function, declare it `nonlocal`. This meter deliberately remembers earlier calls. Keeping that memory inside one factory invocation prevents other towers from changing it.

## Hints

1. Initialize the peak once when the factory runs.
2. A low reading must not erase a previous peak.

## Starter: guided

```diff
-        peak = max(peak, value)
+        # Which value includes earlier samples?
+        peak = max(baseline, value)
```

## Starter: standard

```python
def peak_meter(baseline):
    def sample(value):
        return value
    return sample
```

## Starter: challenge

```python

```

## Checks

```python
meter = get("peak_meter")(2)
expect("First rise", lambda: meter(8), 8)
expect("Wind subsides", lambda: meter(1), 8)
```

## Hidden checks

```python
other = get("peak_meter")(-8)
expect("Second tower", lambda: [other(-9),other(-3),other(-7)], [-8,-3,-3])
expect("Original tower unchanged", lambda: meter(5), 8)
```

## Solution

```python
def peak_meter(baseline):
    peak = baseline
    def sample(value):
        nonlocal peak
        peak = max(peak, value)
        return peak
    return sample
```

## Restored

Two towers share one program and keep separate history.
