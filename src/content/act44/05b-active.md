---
id: skiff-active
kind: code
language: python
title: Advance a fleet once per frame
system: Beacon watch
symbol: controller
scene: tests
skills: python-game
---

## Briefing

The drift monitor has been advancing surviving objects twice, which makes their speed depend on whether they are near the edge.

## Objective

Write `drift_step(objects, dt)`. Call advance(dt) exactly once for each object. Return a fresh list containing the same objects whose calls returned True, in input order. Each advance updates its own object. Do not change the input list’s membership.

## Concept

A method can both update a value and return a decision. Calling it twice repeats the update. Call it once per object, and append the object to a new list if the call returned True.

A **list comprehension** writes that loop in one line. `[n for n in numbers if n > 5]` builds a new list from every `n` in `numbers` that passes the condition.

## Setup

```text
python-arcade
```

## Hints

1. The condition should perform the only call to advance.
2. Keep the object itself, not the return value.

## Starter: guided

```diff
-    return [obj for obj in objects if obj.advance(dt)]
+    # How many times is a surviving object moved?
+    return [obj for obj in objects if obj.advance(dt) and obj.advance(dt)]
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


def drift_step(objects, dt):
    return list(objects)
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
D = get("Drift")
a, b = D("ice", 40, 100, 60), D("buoy", 80, 204, 60)
objects = [a,b]
result = get("drift_step")(objects,0.05)
check("One survivor", lambda: result == [a] and objects == [a,b])
expect("One step", lambda: a.y, 103)
```

## Hidden checks

```python
class Probe:
    def __init__(self, keep):
        self.calls, self.keep = [], keep
    def advance(self, dt):
        self.calls.append(dt)
        return self.keep
items = [Probe(True), Probe(False), Probe(True)]
kept = get("drift_step")(items, 0.02)
check("Exact call count", lambda: all(p.calls == [0.02] for p in items))
check("Same objects", lambda: kept == [items[0], items[2]])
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


def drift_step(objects, dt):
    return [obj for obj in objects if obj.advance(dt)]
```

## Restored

The current now carries each object exactly once per tick.
