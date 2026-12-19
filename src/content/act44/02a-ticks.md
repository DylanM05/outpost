---
id: skiff-ticks
kind: predict
language: python
title: Read the frame clock
system: Pilot controls
symbol: controller
scene: console
skills: python-motion, reading-code
---

## Briefing

One computer draws twice as often as another. Check how far the boat travels over the same time.

## Objective

Carry the new position into the next frame, converting each interval from milliseconds. Type each line exactly as it prints.

## Concept

A clock reports the time between frames in milliseconds. Divide by 1000 to get seconds. Multiplying speed in pixels per second by elapsed seconds gives displacement in pixels. Keep a fractional position between frames and round only when choosing a pixel to draw.

## Hints

1. Each 25 millisecond frame moves the boat two pixels.
2. The 50 millisecond frame covers both earlier intervals together.

## Program

```python
x = 10.0
for ms in [25, 25, 50]:
    x += 80 * (ms / 1000)
    print(round(x))
```

## Output

```text
12
14
18
```

## Restored

The navigation log records distance independently of drawing frequency.
