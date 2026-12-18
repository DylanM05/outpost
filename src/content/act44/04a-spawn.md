---
id: skiff-spawn
kind: code
language: python
title: Mix ice and supplies
system: Drift monitor
symbol: instrument
scene: tests
skills: python-game
---

## Briefing

The practice channel needs a repeatable sequence of hazards and rewards. Two trainees using the same seed should face the same course.

## Objective

Write `spawn(rng, count)` returning a new Drift. For a zero-based count, every multiple of 3 including zero is a buoy. All others are ice. Use one call to `rng.randint(30, 290)` for x. Start y at -12. Speed is 70 plus twice the count, capped at 125 pixels per second.

## Concept

A local `random.Random(seed)` object keeps its own sequence. Passing it into the factory gives control over repeatability. A remainder of zero identifies the first item of a repeating group. A speed ceiling keeps the game playable in a long run.

## Setup

```text
python-arcade
```

## Hints

1. Count 3 is the fourth item in the stream.
2. The speed cap applies even after hundreds of objects.

## Starter: guided

```diff
-    speed = min(125, 70 + 2 * count)
+    # What is the maximum speed allowed during a long run?
+    speed = min(150, 70 + 2 * count)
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
        self.y += self.speed * dt
        return self.y - self.radius < 200


def spawn(rng, count):
    return Drift("ice", 160, -12, 70)
```

## Starter: challenge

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

## Checks

```python
import random
def sample(i):
    item = get("spawn")(random.Random(5), i)
    return item.kind, item.x, item.y, item.speed
x = random.Random(5).randint(30,290)
expect("First supply", lambda: sample(0), ("buoy", x, -12, 70))
expect("Early ice", lambda: sample(1), ("ice", x, -12, 72))
expect("Long run", lambda: sample(90), ("buoy", x, -12, 125))
```

## Hidden checks

```python
class Source:
    def __init__(self):
        self.calls = []
    def randint(self, low, high):
        self.calls.append((low,high))
        return high
r = Source()
ice = get("spawn")(r, 2)
check("One request", lambda: r.calls == [(30,290)] and ice.x == 290 and ice.kind == "ice" and ice.radius == 12)
expect("Repeat pattern", lambda: sample(3)[0], "buoy")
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


def spawn(rng, count):
    kind = "buoy" if count % 3 == 0 else "ice"
    x = rng.randint(30, 290)
    speed = min(125, 70 + 2 * count)
    return Drift(kind, x, -12, speed)
```

## Restored

The drill coordinator can reproduce a challenging run by keeping its seed.
