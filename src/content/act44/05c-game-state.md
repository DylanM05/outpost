---
id: skiff-game-state
kind: code
language: python
title: Start a fresh training run
system: Beacon watch
symbol: controller
scene: tests
skills: python-game
---

## Briefing

A second trainee inherited a drifting obstacle and the previous pilot’s score. Every launch needs an independent starting state.

## Objective

Define `Game(seed=7)`. Each instance starts with its own `random.Random(seed)` in rng, a fresh Skiff in player, an empty list in objects, elapsed and scroll at 0.0, count and score at 0, and over set to False. Do not draw or spawn anything during initialization.

## Concept

A class attribute is shared across instances. For mutable state like a list of active objects, assign it on self inside the constructor. A dedicated random number generator per run also prevents one trainee’s practice from changing the next trainee’s sequence.

## Setup

```text
python-arcade
```

## Hints

1. Initialize all fields in __init__.
2. The constructor accepts seeds other than seven.

## Starter: guided

```diff
-        self.rng = random.Random(seed)
+        # Which value chooses the course for this run?
+        self.rng = random.Random(7)
```

## Starter: standard

```python
import random


class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        self.x = max(24, min(296, self.x + 140 * axis * dt))


class Game:
    def __init__(self, seed=7):
        self.objects = []
        self.score = 0
```

## Starter: challenge

```python
import random


class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        self.x = max(24, min(296, self.x + 140 * axis * dt))
```

## Checks

```python
import random
a, b = get("Game")(), get("Game")(99)
check("Ready at the dock", lambda: a.player.x == 160 and not a.objects and not a.over and (a.elapsed,a.scroll,a.score,a.count) == (0,0,0,0))
check("Course seed", lambda: b.rng.random() == random.Random(99).random())
check("Default course", lambda: a.rng.random() == random.Random(7).random())
```

## Hidden checks

```python
a.objects.append(1)
a.player.move(0.02, 1)
check("Independent starts", lambda: not b.objects and b.player.x == 160 and a.rng is not b.rng)
```

## Solution

```python
import random


class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        self.x = max(24, min(296, self.x + 140 * axis * dt))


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
```

## Restored

Each new trainee starts at the dock with an empty channel.
