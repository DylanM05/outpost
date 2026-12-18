---
id: skiff-drift
kind: code
language: python
title: Retire objects beyond the screen
system: Hull mechanics
symbol: equipment
scene: tests
skills: python-motion, python-game
---

## Briefing

A supply buoy vanished while its light was still on the screen. Track the top edge of each object as the current carries it down.

## Objective

Complete `Drift.advance(self, dt)`. Increase y by speed times elapsed seconds. Return True while the top edge of the object remains strictly above y = 200, even when the object is still entering from the top. Return False once its top edge reaches 200 or passes it. Keep x and all other fields unchanged.

## Concept

The center is only one point on a moving object. For a circular object, the top edge lies one radius above the center. On this display, above means a smaller y coordinate. Use the updated position when deciding whether the current still carries any part of the object through the game.

## Setup

```text
python-arcade
```

## Hints

1. Calculate the new center before the test.
2. A buoy centered at 202 still covers a few rows of pixels.

## Starter: guided

```diff
-        return self.y - self.radius < 200
+        # Which edge disappears last?
+        return self.y < 200
```

## Starter: standard

```python
class Drift:
    def __init__(self, kind, x, y, speed):
        self.kind = kind
        self.x = x
        self.y = float(y)
        self.speed = speed
        self.radius = 5 if kind == "buoy" else 12

    def advance(self, dt):
        return True
```

## Starter: challenge

```python

```

## Checks

```python
b = get("Drift")("buoy", 40, 197, 100)
expect("Tail visible", lambda: b.advance(0.05), True)
expect("New position", lambda: b.y, 202)
expect("Fully gone", lambda: b.advance(0.03), False)
```

## Hidden checks

```python
ice = get("Drift")("ice", 10, 210, 10)
expect("Wider ice", lambda: ice.advance(0.05), True)
expect("Keep x", lambda: ice.x, 10)
expect("Above the screen", lambda: get("Drift")("buoy", 30, -10, 50).advance(0.02), True)
```

## Solution

```python
class Drift:
    def __init__(self, kind, x, y, speed):
        self.kind = kind
        self.x = x
        self.y = float(y)
        self.speed = speed
        self.radius = 5 if kind == "buoy" else 12

    def advance(self, dt):
        self.y += self.speed * dt
        return self.y - self.radius < 200
```

## Restored

Floating objects leave the display only after their last visible edge clears it.
