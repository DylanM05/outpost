---
id: skiff-close
kind: code
language: python
title: Respect the exit signal
system: Pilot controls
symbol: controller
scene: tests
skills: python-pygame
---

## Briefing

The operator needs to leave a training run with the window close button or the Escape key, even when a mouse event arrives first.

## Objective

Write `closing(events)`. Return True if any Pygame event has type QUIT or is a KEYDOWN for K_ESCAPE. Return False otherwise. Ignore key releases. Some events have no key field.

## Concept

A desktop game polls `pygame.event.get()` once per frame. An event has a type and additional fields specific to that type. Use a short-circuiting `and` to test the type before reading the key field. A loop that returns True at the first match works well. `any` writes the same search in one expression. For example, `any(n > 5 for n in numbers)` is True if at least one number is above 5.

## Setup

```text
python-arcade
```

## Hints

1. Inspect every event until one requests exit.
2. Check for a key press before reading its key.

## Starter: guided

```diff
-               (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE)
+               # Should Escape take effect on press or release?
+               (e.type == pygame.KEYUP and e.key == pygame.K_ESCAPE)
```

## Starter: standard

```python
import pygame


def closing(events):
    return False
```

## Starter: challenge

```python
import pygame
```

## Checks

```python
import pygame
event = pygame.event.Event
expect("Window closes", lambda: get("closing")([event(pygame.MOUSEMOTION), event(pygame.QUIT)]), True)
expect("Escape pressed", lambda: get("closing")([event(pygame.KEYDOWN, key=pygame.K_ESCAPE)]), True)
expect("Quiet frame", lambda: get("closing")([]), False)
```

## Hidden checks

```python
expect("Release ignored", lambda: get("closing")([event(pygame.KEYUP, key=pygame.K_ESCAPE)]), False)
expect("Other key", lambda: get("closing")([event(pygame.KEYDOWN, key=pygame.K_LEFT)]), False)
```

## Solution

```python
import pygame


def closing(events):
    return any(e.type == pygame.QUIT or
               (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE)
               for e in events)
```

## Restored

The pilot can end a run immediately from the keyboard or window.
