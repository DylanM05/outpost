---
id: skiff-skiff-shape
kind: code
language: python
title: Plot the skiff silhouette
system: Harbor display
symbol: instrument
scene: tests
skills: python-pygame
---

## Briefing

The bow points upstream. Draw its silhouette from three offsets so it follows the pilot’s position.

## Objective

Write `draw_skiff(surface, x, y)`. Draw a filled triangle in `(223, 243, 225)`. The bow is at `(x, y - 10)`. The two stern corners are `(x - 8, y + 8)` and `(x + 8, y + 8)`. The position is given in whole pixels.

## Concept

A polygon connects points in order and closes the last edge automatically. Use `pygame.draw.polygon(surface, color, points)`. Defining each point relative to a shared center lets the entire hull move without changing its shape. On a screen, subtracting from y moves the bow up.

## Setup

```text
python-arcade
```

## Hints

1. The stern sits below the center.
2. The two corners need opposite horizontal offsets.

## Starter: guided

```diff
-    points = [(x, y - 10), (x - 8, y + 8), (x + 8, y + 8)]
+    # Is the starboard corner as wide as the port corner?
+    points = [(x, y - 10), (x - 8, y + 8), (x + 2, y + 8)]
```

## Starter: standard

```python
import pygame


def draw_skiff(surface, x, y):
    points = []
```

## Starter: challenge

```python
import pygame
```

## Checks

```python
import pygame
s = pygame.Surface((80, 60))
get("draw_skiff")(s, 40, 30)
def hull(x, y):
    return s.get_at((x,y))[:3] == (223,243,225)
check("Upstream bow", lambda: hull(40,21) and hull(40,30))
check("Full stern", lambda: hull(34,37) and hull(46,37), "Both sides extend eight pixels.")
```

## Hidden checks

```python
s.fill((0,0,0))
get("draw_skiff")(s, 20, 25)
check("Move the shape", lambda: hull(20,15) and hull(12,33) and hull(28,33) and not hull(13,17) and not hull(40,30))
```

## Solution

```python
import pygame


def draw_skiff(surface, x, y):
    points = [(x, y - 10), (x - 8, y + 8), (x + 8, y + 8)]
    pygame.draw.polygon(surface, (223, 243, 225), points)
```

## Restored

The pilot can tell which direction the skiff faces.
