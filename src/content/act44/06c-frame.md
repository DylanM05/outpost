---
id: skiff-frame
kind: code
language: python
title: Present a desktop frame
system: Launch ramp
symbol: equipment
scene: tests
skills: python-pygame, python-game
---

## Briefing

The harbor office has a large display. Scale up a single completed frame before making it visible to the pilot.

## Objective

Write `frame(pg, game, window, surface, clock)`. Here `pg` is the Pygame module or a test substitute. Poll `pg.event.get()` once. If `closing` detects an exit, immediately return False. Otherwise call `seconds(clock)`, read `pg.key.get_pressed()` and pass elapsed seconds and the steering result to `game.update`. Call `game.draw(surface)`, scale the surface to the window, flip the display once and return True.

## Concept

The small surface is your drawing buffer. `pg.transform.scale(source, size, destination)` writes a scaled image directly to the destination. The window tells you its size with `window.get_size()`. Call `pg.display.flip()` after all drawing is done. Returning a boolean lets the outer loop decide when to stop. A short, single-frame function also lets a test supply a clock and a sequence of key presses.

## Setup

```text
python-arcade
```

## Hints

1. Use the early return to leave the display alone on exit.
2. Draw to the small surface first, then scale into the window before presenting it.

## Starter: guided

```diff
-    pg.display.flip()
+    # Which call makes a completed frame visible?
+    pass
```

## Starter: standard

```python
import pygame


def steering(keys):
    return int(keys[pygame.K_RIGHT]) - int(keys[pygame.K_LEFT])


def closing(events):
    return any(e.type == pygame.QUIT or
               (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE)
               for e in events)


def seconds(clock):
    ms = clock.tick(60)
    return min(ms / 1000, 0.05)


def frame(pg, game, window, surface, clock):
    if closing(pg.event.get()):
        return False
    return True
```

## Starter: challenge

```python
import pygame


def steering(keys):
    return int(keys[pygame.K_RIGHT]) - int(keys[pygame.K_LEFT])


def closing(events):
    return any(e.type == pygame.QUIT or
               (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE)
               for e in events)


def seconds(clock):
    ms = clock.tick(60)
    return min(ms / 1000, 0.05)
```

## Checks

```python
import pygame
from types import SimpleNamespace as NS
def simulate(events, left, right):
    calls = []
    def events_for_frame():
        calls.append("events")
        return events
    canvas = pygame.Surface((320, 200))
    window = pygame.Surface((640, 400))
    pg = NS(event=NS(get=events_for_frame), transform=pygame.transform,
            display=NS(flip=lambda: calls.append(("flip", window.get_at((639,399)).r))),
            key=NS(get_pressed=lambda: {pygame.K_LEFT: left, pygame.K_RIGHT: right}))
    def draw(target):
        calls.append("draw")
        target.fill((70,90,110))
    game = NS(update=lambda dt, axis: calls.append((dt, axis)), draw=draw)
    clock = NS(tick=lambda fps: 25 if fps == 60 else 0)
    result = get("frame")(pg, game, window, canvas, clock)
    return result, calls
ok, log = simulate([], False, True)
check("Keep running", lambda: ok is True)
expect("Time and steering", lambda: log[:3], ["events", (0.025,1), "draw"])
expect("Present scaled image", lambda: log[3:], [("flip",70)])
```

## Hidden checks

```python
expect("Exit before updating", lambda: simulate([pygame.event.Event(pygame.QUIT)], True, False), (False, ["events"]))
expect("Both keys", lambda: simulate([], True, True), (True, ["events", (0.025,0), "draw", ("flip",70)]))
```

## Solution

```python
import pygame


def steering(keys):
    return int(keys[pygame.K_RIGHT]) - int(keys[pygame.K_LEFT])


def closing(events):
    return any(e.type == pygame.QUIT or
               (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE)
               for e in events)


def seconds(clock):
    ms = clock.tick(60)
    return min(ms / 1000, 0.05)


def frame(pg, game, window, surface, clock):
    if closing(pg.event.get()):
        return False
    dt = seconds(clock)
    keys = pg.key.get_pressed()
    game.update(dt, steering(keys))
    game.draw(surface)
    pg.transform.scale(surface, window.get_size(), window)
    pg.display.flip()
    return True
```

## Restored

A complete frame reaches the desktop display in one flip.
