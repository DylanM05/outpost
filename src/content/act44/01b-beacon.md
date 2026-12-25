---
id: skiff-beacon
kind: code
language: python
title: Light a marker buoy
system: Harbor display
symbol: instrument
scene: tests
skills: python-pygame
---

## Briefing

Buoys carry supplies across the channel. Their amber lights should be visible against the water.

## Objective

Write `beacon(surface, x, y)`. Draw a filled amber circle centered on pixel (x, y) with radius 5 and color `(255, 185, 54)`. Change the supplied surface in place and leave the rest of the water alone.

## Concept

Pygame coordinates start at the top left. A larger x is farther right and a larger y is lower down. The call `pygame.draw.circle(surface, color, center, radius)` paints a solid disk. A positive final width argument draws only a ring. Inspect a pixel with `surface.get_at((x, y))`.

## Setup

```text
python-arcade
```

## Hints

1. Pass a pair for the center.
2. A ring would leave the center unchanged.

## Starter: guided

```diff
-    pygame.draw.circle(surface, (255, 185, 54), (x, y), 5)
+    # Does the light reach the middle of the buoy?
+    pygame.draw.circle(surface, (255, 185, 54), (x, y), 5, 1)
```

## Starter: standard

```python
import pygame


def beacon(surface, x, y):
    pass
```

## Starter: challenge

```python
import pygame
```

## Checks

```python
import pygame
s = pygame.Surface((60, 40))
s.fill((12, 36, 53))
get("beacon")(s, 30, 15)
expect("Amber center", lambda: tuple(s.get_at((30, 15)))[:3], (255, 185, 54))
expect("Surrounding water", lambda: tuple(s.get_at((38, 15)))[:3], (12, 36, 53))
```

## Hidden checks

```python
other = pygame.Surface((48, 30))
get("beacon")(other, 17, 21)
check("Five-pixel radius", lambda: other.get_at((20, 21))[:3] == (255,185,54) and other.get_at((23,21))[:3] == (0,0,0))
exact = pygame.Surface((48, 30))
pygame.draw.circle(exact, (255, 185, 54), (17, 21), 5)
check("No larger or smaller", lambda: all(other.get_at((x, y)) == exact.get_at((x, y)) for x in range(48) for y in range(30)), "Use a radius of exactly 5.")
```

## Solution

```python
import pygame


def beacon(surface, x, y):
    pygame.draw.circle(surface, (255, 185, 54), (x, y), 5)
```

## Restored

Supply markers now stand out against the channel.
