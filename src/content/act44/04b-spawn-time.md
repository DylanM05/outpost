---
id: skiff-spawn-time
kind: code
language: python
title: Preserve the spawn timer
system: Drift monitor
symbol: instrument
scene: tests
skills: python-game, python-motion
---

## Briefing

The next object arrives every three quarters of a second. Starting the timer at zero after a late frame gradually slows the stream.

## Objective

Write `advance_clock(elapsed, dt)`. Add dt to elapsed. If the sum reaches 0.75 seconds, return a tuple of the leftover time after subtracting 0.75 and True. Otherwise return the updated time and False. Inputs satisfy `0 <= elapsed < 0.75` and `0 <= dt <= 0.05`.

## Concept

An accumulator carries a partial interval from frame to frame. Subtracting one full interval preserves any extra time. At the given frame cap, no call can cross more than one threshold. A tuple returns both the new timer and the decision to create an object.

## Setup

```text
python-arcade
```

## Hints

1. Test the updated clock against the interval.
2. The next wait has already begun when a frame crosses the boundary.

## Starter: guided

```diff
-        return elapsed - 0.75, True
+        # How much of the next interval has already elapsed?
+        return 0, True
```

## Starter: standard

```python
def advance_clock(elapsed, dt):
    return elapsed, False
```

## Starter: challenge

```python

```

## Checks

```python
def step(t, dt):
    value, ready = get("advance_clock")(t,dt)
    return round(value,6), ready
expect("Still waiting", lambda: step(0.5,0.02), (0.52, False))
expect("On the tick", lambda: step(0.72,0.03), (0.0, True))
expect("Carry extra time", lambda: step(0.74,0.04), (0.03, True))
```

## Hidden checks

```python
expect("No movement", lambda: step(0.1,0), (0.1,False))
expect("Fresh run", lambda: step(0,0.05), (0.05,False))
```

## Solution

```python
def advance_clock(elapsed, dt):
    elapsed += dt
    if elapsed >= 0.75:
        return elapsed - 0.75, True
    return elapsed, False
```

## Restored

The current keeps a steady cadence even with uneven frames.
