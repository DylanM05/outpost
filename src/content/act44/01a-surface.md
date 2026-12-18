---
id: skiff-surface
kind: code
language: python
title: Prepare the harbor display
system: Harbor display
symbol: instrument
scene: tests
skills: python-pygame
---

## Briefing

An operator will steer the skiff from a small monitor. Build the surface that holds one frame of the game.

## Objective

Write `water(width, height)`. Return a new Pygame Surface of that size, filled with the harbor’s deep blue `(12, 36, 53)`. The dimensions are positive. Do not open a window.

Outpost includes pygame-ce. For desktop practice, create a new folder and run `python3 -m venv .venv` there. In a Unix shell run `source .venv/bin/activate` and `python -m pip install pygame-ce`. Confirm the setup with `python -c "import pygame; print(pygame.version.ver)"`. Keep this environment for the final game.

## Concept

A surface stores pixels. Its constructor takes one tuple containing width followed by height. For instance, `pygame.Surface((80, 50))` creates a buffer eighty pixels across. A color is a tuple of red, green and blue amounts, each from 0 to 255. `surface.fill(color)` changes the surface in place and returns a rectangle describing the changed area. Return the original surface.

## Setup

```text
python-arcade
```

## Hints

1. Wrap the dimensions in a tuple.
2. Compare the first and last color channels to the requested blue.

## Starter: guided

```diff
-    canvas.fill((12, 36, 53))
+    # Is the strongest channel red or blue?
+    canvas.fill((53, 36, 12))
```

## Starter: standard

```python
import pygame


def water(width, height):
    return pygame.Surface((width, height))
```

## Starter: challenge

```python
import pygame
```

## Checks

```python
s = get("water")(320, 200)
expect("Landscape display", lambda: s.get_size(), (320, 200))
expect("Blue channel", lambda: tuple(s.get_at((0, 0)))[:3], (12, 36, 53))
```

## Hidden checks

```python
other = get("water")(17, 9)
check("Fresh surface", lambda: other is not s and other.get_size() == (17, 9))
expect("Entire display", lambda: tuple(other.get_at((16, 8)))[:3], (12, 36, 53))
```

## Solution

```python
import pygame


def water(width, height):
    canvas = pygame.Surface((width, height))
    canvas.fill((12, 36, 53))
    return canvas
```

## Restored

The monitor lights up in deep harbor blue.
