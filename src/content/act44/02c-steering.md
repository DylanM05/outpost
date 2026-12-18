---
id: skiff-steering
kind: code
language: python
title: Read both helm keys
system: Pilot controls
symbol: controller
scene: tests
skills: python-pygame
---

## Briefing

The pilot sometimes presses the next direction before releasing the first. Give both keys equal weight.

## Objective

Write `steering(keys)`. The argument supports indexing by `pygame.K_LEFT` and `pygame.K_RIGHT`, returning booleans. Return -1 for left alone, 1 for right alone and 0 for both or neither.

## Concept

Movement uses the current held state each frame. Pygame supplies it with `pygame.key.get_pressed()`. Each boolean can be converted to an integer. Give the right key a positive contribution and the left one a negative contribution. When both are pressed the two contributions cancel.

## Setup

```text
python-arcade
```

## Hints

1. Use the named Pygame key constants.
2. Test the two directions independently.

## Starter: guided

```diff
-    return int(keys[pygame.K_RIGHT]) - int(keys[pygame.K_LEFT])
+    # Which key contributes a negative direction?
+    return int(keys[pygame.K_RIGHT]) + int(keys[pygame.K_LEFT])
```

## Starter: standard

```python
import pygame


def steering(keys):
    return 0
```

## Starter: challenge

```python
import pygame
```

## Checks

```python
import pygame
def read(left, right):
    return get("steering")({pygame.K_LEFT: left, pygame.K_RIGHT: right})
expect("Right", lambda: read(False, True), 1)
expect("Left", lambda: read(True, False), -1)
expect("Idle", lambda: read(False, False), 0)
```

## Hidden checks

```python
expect("Both", lambda: read(True, True), 0)
```

## Solution

```python
import pygame


def steering(keys):
    return int(keys[pygame.K_RIGHT]) - int(keys[pygame.K_LEFT])
```

## Restored

The helm settles at neutral when both keys are down.
