---
id: skiff-update
kind: code
language: python
title: Connect the simulation clock
system: Launch ramp
symbol: equipment
scene: tests
skills: python-game, python-motion
---

## Briefing

The pilot controls, timer and collision detector all work in isolation. Decide the order in which they update the channel.

## Objective

Complete `Game.update(dt, axis)`. If over, change nothing. Otherwise move the player, advance scroll by 36 pixels per second modulo 40, then advance the spawn clock. If due, append a new drift using the current count and increment count. Advance all objects including the new one. Resolve contacts, store the survivors, add the points to the existing score and update over. Time steps are at most 0.05 seconds.

## Concept

One update is one slice of simulated time. Moving before collision detection lets the pilot reach a buoy during this frame. A spawn should use the old sequence number. Keep the accumulated score between updates even if the current frame has no contacts.

## Setup

```text
python-arcade
```

## Hints

1. Unpack the clock result and save its leftover time.
2. The encounter result contains points earned in this frame alone.

## Starter: guided

```diff
-        self.score += points
+        # Do earlier rewards survive a quiet frame?
+        self.score = points
```

## Starter: standard

```python
import random
import pygame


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


def spawn(rng, count):
    kind = "buoy" if count % 3 == 0 else "ice"
    x = rng.randint(30, 290)
    speed = min(125, 70 + 2 * count)
    return Drift(kind, x, -12, speed)


def advance_clock(elapsed, dt):
    elapsed += dt
    if elapsed >= 0.75:
        return elapsed - 0.75, True
    return elapsed, False


def drift_step(objects, dt):
    return [obj for obj in objects if obj.advance(dt)]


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


class Game:
    def __init__(self, seed=7):
        self.rng = random.Random(seed)
        self.player = Skiff()
        self.objects = []
        self.elapsed = 0.0
        self.count = 0
        self.score = 0
        self.over = False
        self.scroll = 0.0

    def update(self, dt, axis):
        if self.over:
            return
```

## Starter: challenge

```python
import random
import pygame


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


def spawn(rng, count):
    kind = "buoy" if count % 3 == 0 else "ice"
    x = rng.randint(30, 290)
    speed = min(125, 70 + 2 * count)
    return Drift(kind, x, -12, speed)


def advance_clock(elapsed, dt):
    elapsed += dt
    if elapsed >= 0.75:
        return elapsed - 0.75, True
    return elapsed, False


def drift_step(objects, dt):
    return [obj for obj in objects if obj.advance(dt)]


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

## Checks

```python
g = get("Game")()
g.score = 10
g.elapsed = 0.74
g.update(0.02, 1)
check("Move and spawn", lambda: abs(g.player.x-162.8) < 0.001 and g.count == 1 and len(g.objects) == 1 and abs(g.objects[0].y+10.6) < 0.001)
expect("Keep the score", lambda: g.score, 10)
check("Carry the clock", lambda: abs(g.elapsed-0.01) < 0.001 and abs(g.scroll-0.72) < 0.001)
```

## Hidden checks

```python
g = get("Game")()
g.objects = [get("Drift")("buoy",160,164,60),get("Drift")("ice",160,164,60)]
g.scroll = 39.5
g.update(0.05,0)
check("Last frame", lambda: g.score == 5 and g.over and not g.objects and abs(g.scroll-1.3)<0.001)
g.update(0.05,-1)
check("Frozen", lambda: g.player.x == 160 and abs(g.scroll-1.3)<0.001 and g.score == 5)
```

## Solution

```python
import random
import pygame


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


def spawn(rng, count):
    kind = "buoy" if count % 3 == 0 else "ice"
    x = rng.randint(30, 290)
    speed = min(125, 70 + 2 * count)
    return Drift(kind, x, -12, speed)


def advance_clock(elapsed, dt):
    elapsed += dt
    if elapsed >= 0.75:
        return elapsed - 0.75, True
    return elapsed, False


def drift_step(objects, dt):
    return [obj for obj in objects if obj.advance(dt)]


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


class Game:
    def __init__(self, seed=7):
        self.rng = random.Random(seed)
        self.player = Skiff()
        self.objects = []
        self.elapsed = 0.0
        self.count = 0
        self.score = 0
        self.over = False
        self.scroll = 0.0

    def update(self, dt, axis):
        if self.over:
            return
        self.player.move(dt, axis)
        self.scroll = (self.scroll + 36 * dt) % 40
        self.elapsed, due = advance_clock(self.elapsed, dt)
        if due:
            self.objects.append(spawn(self.rng, self.count))
            self.count += 1
        active = drift_step(self.objects, dt)
        self.objects, points, self.over = resolve(self.player, active)
        self.score += points
```

## Restored

The steering and the current now share one clock.
