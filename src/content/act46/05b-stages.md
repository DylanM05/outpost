---
id: wind-stages
kind: predict
language: python
title: Trace a curried calibration
system: Threshold dial
symbol: equipment
scene: console
skills: python-wrappers, functional, reading-code
---

## Briefing

The hardware team configures the multiplier at installation, the offset each morning and the reading each second. Follow those three stages.

## Objective

Pair each station with its scale and offset before applying either function. Type each line exactly as it prints.

## Concept

Currying expresses a function of several arguments as a sequence of functions with one argument each. Each intermediate value is itself callable. Assigning that value to a name lets you reuse the same settings without recalculating them. Translate `configure(a)(b)(x)` into three calls made from left to right.

## Hints

1. The first call stores the multiplier.
2. The last call multiplies the reading before adding the offset.

## Program

```python
def configure(scale):
    return lambda offset: lambda x: scale * x + offset


double = configure(2)
west = double(3)
east = double(-1)
print(west(5), east(5))
print(configure(3)(0)(4))
print(west(0))
```

## Output

```text
13 9
12
3
```

## Restored

Installers can reuse one multiplier with several offsets.
