---
id: skiff-pilot
kind: code
language: python
title: Keep the pilot inside the channel
system: Hull mechanics
symbol: equipment
scene: tests
skills: python-motion
---

## Briefing

The banks extend 16 pixels into each side of the 320-pixel display. The skiff must stop before scraping either bank.

## Objective

Complete `Skiff.move(self, dt, axis)`. Move horizontally at 140 pixels per second multiplied by the axis of -1, 0 or 1. Clamp the center to 24 through 296 inclusive. Store the new x on the skiff, keeping fractional pixels. Do not change y, radius or other skiffs. The time step dt is in seconds.

## Concept

An instance owns a position across frames. Update `self.x` using the old value and the signed displacement. The closest safe position to either bank is one radius away. Cap the upper end with `min` and the lower end with `max`. Keep the value as a float for the next frame.

## Setup

```text
python-arcade
```

## Hints

1. The displacement is speed times direction times elapsed time.
2. At the right bank the center still needs space for its radius.

## Starter: guided

```diff
-        self.x = max(24, min(296, self.x + 140 * axis * dt))
+        # Does the right edge of the hull fit inside the water?
+        self.x = max(24, min(304, self.x + 140 * axis * dt))
```

## Starter: standard

```python
class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        pass
```

## Starter: challenge

```python

```

## Checks

```python
s = get("Skiff")(100)
s.move(0.025, 1)
expect("Keep half pixels", lambda: s.x, 103.5)
b = get("Skiff")(295)
b.move(0.05, 1)
expect("Right bank", lambda: b.x, 296)
```

## Hidden checks

```python
b.move(0.05, -1)
expect("Steer away", lambda: b.x, 289)
s = get("Skiff")(25)
s.move(0.05, -1)
s.move(0.05, 0)
expect("Left bank", lambda: (s.x, s.y, s.radius), (24, 166, 8))
```

## Solution

```python
class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        self.x = max(24, min(296, self.x + 140 * axis * dt))
```

## Restored

The skiff travels smoothly between the channel banks.
