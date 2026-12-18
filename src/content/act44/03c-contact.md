---
id: skiff-contact
kind: code
language: python
title: Detect a glancing collision
system: Hull mechanics
symbol: equipment
scene: tests
skills: python-motion
---

## Briefing

The skiff can collect a buoy with the very edge of its hull. A diagonal near miss should still be safe.

## Objective

Write `touches(a, b)` for objects with x, y and radius fields. Return a boolean indicating whether their circular hit areas overlap or touch. Include exact contact. Use both axes and do not modify either object.

## Concept

Compare the center distance with the sum of both radii. Squaring both nonnegative sides avoids a square root. Pythagoras gives the squared distance as `dx * dx + dy * dy`. Comparing x and y separately would produce a box with false hits near the corners.

## Setup

```text
python-arcade
```

## Hints

1. Add the radii before squaring.
2. What happens at exactly one combined radius?

## Starter: guided

```diff
-    return dx * dx + dy * dy <= (a.radius + b.radius) ** 2
+    # Does a tangent count as contact?
+    return dx * dx + dy * dy < (a.radius + b.radius) ** 2
```

## Starter: standard

```python
def touches(a, b):
    dx, dy = a.x - b.x, a.y - b.y
    return False
```

## Starter: challenge

```python

```

## Checks

```python
from types import SimpleNamespace
def circle(x, y, r):
    return SimpleNamespace(x=x, y=y, radius=r)
p = circle(10, 20, 2)
expect("Three-four-five", lambda: get("touches")(p, circle(13, 24, 3)), True)
expect("Diagonal miss", lambda: get("touches")(p, circle(14, 24, 3)), False)
expect("Overlap", lambda: get("touches")(p, circle(11, 20, 1)), True)
```

## Hidden checks

```python
expect("Different radii", lambda: get("touches")(circle(3,0,12), circle(20,0,5)), True)
expect("Same center", lambda: get("touches")(p,p), True)
expect("Just beyond", lambda: get("touches")(p,circle(10,25.01,3)), False)
```

## Solution

```python
def touches(a, b):
    dx, dy = a.x - b.x, a.y - b.y
    return dx * dx + dy * dy <= (a.radius + b.radius) ** 2
```

## Restored

The collision log now distinguishes a brush from a near miss.
