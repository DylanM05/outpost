---
id: skiff-score
kind: code
language: python
title: Resolve every encounter
system: Beacon watch
symbol: controller
scene: tests
skills: python-game, python-motion
---

## Briefing

Several objects can reach the boat on the same frame. Removing one from a list during a loop can skip its neighbor.

## Objective

Write `resolve(skiff, objects)` returning `(survivors, points, lost)`. Use touches to remove every colliding object. Each touching buoy earns five points. Any touching ice sets lost to True. Include all rewards even on a losing frame. Keep the other original objects in order in a fresh list and leave the input list unchanged.

## Concept

A frame has one initial collection and one result collection. Building a fresh list lets the loop inspect each original object exactly once. Keep the point total and the loss flag separate. A second reward should add to the first, and no later encounter should undo a collision with ice.

## Setup

```text
python-arcade
```

## Hints

1. Append only objects that did not touch the skiff.
2. More than one buoy can score in the same frame.

## Starter: guided

```diff
-            points += 5
+            # What happens when the second buoy arrives?
+            points = 5
```

## Starter: standard

```python
class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        self.x = max(24, min(296, self.x + 140 * axis * dt))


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


def touches(a, b):
    dx, dy = a.x - b.x, a.y - b.y
    return dx * dx + dy * dy <= (a.radius + b.radius) ** 2


def resolve(skiff, objects):
    return list(objects), 0, False
```

## Starter: challenge

```python
class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        self.x = max(24, min(296, self.x + 140 * axis * dt))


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


def touches(a, b):
    dx, dy = a.x - b.x, a.y - b.y
    return dx * dx + dy * dy <= (a.radius + b.radius) ** 2
```

## Checks

```python
D, S = get("Drift"), get("Skiff")
p = S()
ice = D("ice", 160, 166, 80)
b = D("buoy", 158, 165, 80)
other = D("buoy", 162, 169, 80)
far = D("ice", 30, 166, 80)
items = [b, far, other, ice]
left, points, lost = get("resolve")(p, items)
check("Keep untouched objects", lambda: left == [far] and items == [b, far, other, ice])
expect("Both rewards", lambda: points, 10)
expect("Ice ends the run", lambda: lost, True)
```

## Hidden checks

```python
expect("Empty channel", lambda: get("resolve")(p, []), ([], 0, False))
expect("Only a buoy", lambda: get("resolve")(p, [b]), ([], 5, False))
after = D("ice", 280, 165, 60)
expect("Original order", lambda: get("resolve")(p, [far, b, after]), ([far, after], 5, False))
expect("Rewards after the ice", lambda: get("resolve")(p, [ice, b, far]), ([far], 5, True))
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


def touches(a, b):
    dx, dy = a.x - b.x, a.y - b.y
    return dx * dx + dy * dy <= (a.radius + b.radius) ** 2


def resolve(skiff, objects):
    survivors = []
    points = 0
    lost = False
    for obj in objects:
        if not touches(skiff, obj):
            survivors.append(obj)
        elif obj.kind == "buoy":
            points += 5
        else:
            lost = True
    return survivors, points, lost
```

## Restored

The scorekeeper records every beacon before closing the run.
