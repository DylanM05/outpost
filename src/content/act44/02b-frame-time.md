---
id: skiff-frame-time
kind: code
language: python
title: Bound a slow frame
system: Pilot controls
symbol: controller
scene: tests
skills: python-motion, python-pygame
---

## Briefing

A paused laptop reported an entire second between frames. Moving that far at once would skip over obstacles.

## Objective

Write `seconds(clock)`. Call the supplied Pygame clock’s `tick(60)` once. Convert its nonnegative millisecond result to seconds and return at most 0.05. A reading of 16 becomes 0.016. A reading of 300 becomes 0.05.

## Concept

A Pygame clock can limit the loop to about sixty frames per second and return the elapsed time. A test clock can implement the same method while producing known readings. The time cap keeps an unusually late frame from advancing the simulation by a huge step.

## Setup

```text
python-arcade
```

## Hints

1. Call tick once per update.
2. Apply the cap in the same unit as the converted time.

## Starter: guided

```diff
-    return min(ms / 1000, 0.05)
+    # What should happen after a long pause?
+    return ms / 1000
```

## Starter: standard

```python
import pygame


def seconds(clock):
    ms = clock.tick(60)
    return 0
```

## Starter: challenge

```python
import pygame
```

## Checks

```python
class Clock:
    def __init__(self, ms):
        self.ms, self.calls = ms, []
    def tick(self, rate):
        self.calls.append(rate)
        return self.ms
clock = Clock(16)
expect("Normal frame", lambda: get("seconds")(clock), 0.016)
check("One tick at 60", lambda: clock.calls == [60])
expect("After a delay", lambda: get("seconds")(Clock(300)), 0.05)
```

## Hidden checks

```python
expect("No elapsed time", lambda: get("seconds")(Clock(0)), 0)
expect("At the cap", lambda: get("seconds")(Clock(50)), 0.05)
```

## Solution

```python
import pygame


def seconds(clock):
    ms = clock.tick(60)
    return min(ms / 1000, 0.05)
```

## Restored

A late frame can no longer launch the skiff across the channel.
