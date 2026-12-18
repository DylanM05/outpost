---
id: skiff-render
kind: code
language: python
title: Paint a frame in layers
system: Launch ramp
symbol: equipment
scene: tests
skills: python-pygame, python-game
---

## Briefing

The boat keeps disappearing behind the water layer. Put every object on the screen in the right order without advancing time.

## Objective

Complete `Game.draw(surface)`. Use the supplied painters to draw the water with the current scroll, all drifting objects in list order, then the player on top. The frame is 320 by 200 pixels. Leave game state unchanged, including on a game-over frame.

## Concept

A frame starts with a clean background to cover the previous positions. Every later stroke can cover earlier pixels. Keep drawing separate from updating so you can redraw a paused game without advancing it. The supplied functions use integer pixel coordinates only at paint time.

## Setup

```text
python-arcade
```

## Hints

1. Start with the entire water surface.
2. Which layer should remain visible where a buoy and a skiff overlap?

## Starter: guided

```diff
-        paint_skiff(surface, self.player)
+        # Which painter draws the player after the floating objects?
+        pass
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


def paint_water(surface, scroll):
    surface.fill((12, 36, 53))
    for row in range(-1, 6):
        y = row * 40 + int(scroll)
        for x in range(30, 300, 37):
            offset = (x * 11) % 30
            pygame.draw.line(surface, (27, 65, 81), (x, y + offset), (x + 2, y + offset + 8))
        for edge, side in [(0, 1), (319, -1)]:
            def coast(width, color):
                points = [(edge, y), (edge + side * width, y),
                          (edge + side * (width-4), y+12),
                          (edge + side * (width+1), y+23),
                          (edge + side * width, y+40), (edge, y+40)]
                pygame.draw.polygon(surface, color, points)
            coast(15, (64, 132, 154))
            coast(12, (182, 226, 229))
            coast(6, (230, 246, 240))


def paint_drift(surface, obj):
    x, y = round(obj.x), round(obj.y)
    if obj.kind == "buoy":
        pygame.draw.circle(surface, (155, 98, 28), (x, y), 8, 1)
        pygame.draw.circle(surface, (255, 185, 54), (x, y), 5)
        pygame.draw.circle(surface, (255, 249, 193), (x-2, y-2), 1)
    else:
        rim = [(-12, 1), (-7, -10), (4, -12), (12, -3), (8, 10), (-5, 12)]
        pygame.draw.polygon(surface, (84, 158, 184), [(x+i, y+j) for i,j in rim])
        pygame.draw.polygon(surface, (187, 231, 242), [(x+i, y+j-2) for i,j in rim])
        pygame.draw.polygon(surface, (234, 251, 249), [(x-9,y-2),(x-6,y-10),(x+4,y-12),(x+2,y-5)])


def paint_skiff(surface, player):
    x, y = round(player.x), round(player.y)
    for side in [-1, 1]:
        pygame.draw.line(surface, (63, 136, 156), (x+side*4, y+7), (x+side*10, y+19), 2)
    pygame.draw.polygon(surface, (223, 243, 225), [(x,y-10),(x-8,y+8),(x+8,y+8)])
    pygame.draw.polygon(surface, (232, 81, 40), [(x,y-7),(x-5,y+6),(x+5,y+6)])
    pygame.draw.rect(surface, (25, 48, 56), (x-2,y,5,4))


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

    def draw(self, surface):
        paint_water(surface, self.scroll)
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


def paint_water(surface, scroll):
    surface.fill((12, 36, 53))
    for row in range(-1, 6):
        y = row * 40 + int(scroll)
        for x in range(30, 300, 37):
            offset = (x * 11) % 30
            pygame.draw.line(surface, (27, 65, 81), (x, y + offset), (x + 2, y + offset + 8))
        for edge, side in [(0, 1), (319, -1)]:
            def coast(width, color):
                points = [(edge, y), (edge + side * width, y),
                          (edge + side * (width-4), y+12),
                          (edge + side * (width+1), y+23),
                          (edge + side * width, y+40), (edge, y+40)]
                pygame.draw.polygon(surface, color, points)
            coast(15, (64, 132, 154))
            coast(12, (182, 226, 229))
            coast(6, (230, 246, 240))


def paint_drift(surface, obj):
    x, y = round(obj.x), round(obj.y)
    if obj.kind == "buoy":
        pygame.draw.circle(surface, (155, 98, 28), (x, y), 8, 1)
        pygame.draw.circle(surface, (255, 185, 54), (x, y), 5)
        pygame.draw.circle(surface, (255, 249, 193), (x-2, y-2), 1)
    else:
        rim = [(-12, 1), (-7, -10), (4, -12), (12, -3), (8, 10), (-5, 12)]
        pygame.draw.polygon(surface, (84, 158, 184), [(x+i, y+j) for i,j in rim])
        pygame.draw.polygon(surface, (187, 231, 242), [(x+i, y+j-2) for i,j in rim])
        pygame.draw.polygon(surface, (234, 251, 249), [(x-9,y-2),(x-6,y-10),(x+4,y-12),(x+2,y-5)])


def paint_skiff(surface, player):
    x, y = round(player.x), round(player.y)
    for side in [-1, 1]:
        pygame.draw.line(surface, (63, 136, 156), (x+side*4, y+7), (x+side*10, y+19), 2)
    pygame.draw.polygon(surface, (223, 243, 225), [(x,y-10),(x-8,y+8),(x+8,y+8)])
    pygame.draw.polygon(surface, (232, 81, 40), [(x,y-7),(x-5,y+6),(x+5,y+6)])
    pygame.draw.rect(surface, (25, 48, 56), (x-2,y,5,4))
```

## Checks

```python
import pygame
g = get("Game")()
g.objects = [get("Drift")("buoy",80,60,30)]
surface = pygame.Surface((320,200))
g.draw(surface)
expect("Amber buoy", lambda: surface.get_at((80,60))[:3], (255,185,54))
expect("Pilot window", lambda: surface.get_at((160,166))[:3], (25,48,56))
check("Still frame", lambda: g.objects[0].y == 60 and g.scroll == 0)
```

## Hidden checks

```python
g.over = True
g.objects = [get("Drift")("ice",160,166,20),get("Drift")("ice",110,80,50)]
g.draw(surface)
expect("Pilot above ice", lambda: surface.get_at((160,166))[:3], (25,48,56))
expect("Ice visible", lambda: surface.get_at((110,80))[:3], (187,231,242))
check("Reset background", lambda: surface.get_at((80,60))[:3] != (255,185,54))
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


def paint_water(surface, scroll):
    surface.fill((12, 36, 53))
    for row in range(-1, 6):
        y = row * 40 + int(scroll)
        for x in range(30, 300, 37):
            offset = (x * 11) % 30
            pygame.draw.line(surface, (27, 65, 81), (x, y + offset), (x + 2, y + offset + 8))
        for edge, side in [(0, 1), (319, -1)]:
            def coast(width, color):
                points = [(edge, y), (edge + side * width, y),
                          (edge + side * (width-4), y+12),
                          (edge + side * (width+1), y+23),
                          (edge + side * width, y+40), (edge, y+40)]
                pygame.draw.polygon(surface, color, points)
            coast(15, (64, 132, 154))
            coast(12, (182, 226, 229))
            coast(6, (230, 246, 240))


def paint_drift(surface, obj):
    x, y = round(obj.x), round(obj.y)
    if obj.kind == "buoy":
        pygame.draw.circle(surface, (155, 98, 28), (x, y), 8, 1)
        pygame.draw.circle(surface, (255, 185, 54), (x, y), 5)
        pygame.draw.circle(surface, (255, 249, 193), (x-2, y-2), 1)
    else:
        rim = [(-12, 1), (-7, -10), (4, -12), (12, -3), (8, 10), (-5, 12)]
        pygame.draw.polygon(surface, (84, 158, 184), [(x+i, y+j) for i,j in rim])
        pygame.draw.polygon(surface, (187, 231, 242), [(x+i, y+j-2) for i,j in rim])
        pygame.draw.polygon(surface, (234, 251, 249), [(x-9,y-2),(x-6,y-10),(x+4,y-12),(x+2,y-5)])


def paint_skiff(surface, player):
    x, y = round(player.x), round(player.y)
    for side in [-1, 1]:
        pygame.draw.line(surface, (63, 136, 156), (x+side*4, y+7), (x+side*10, y+19), 2)
    pygame.draw.polygon(surface, (223, 243, 225), [(x,y-10),(x-8,y+8),(x+8,y+8)])
    pygame.draw.polygon(surface, (232, 81, 40), [(x,y-7),(x-5,y+6),(x+5,y+6)])
    pygame.draw.rect(surface, (25, 48, 56), (x-2,y,5,4))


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

    def draw(self, surface):
        paint_water(surface, self.scroll)
        for obj in self.objects:
            paint_drift(surface, obj)
        paint_skiff(surface, self.player)
```

## Restored

The skiff appears on top of a clean channel every frame.
