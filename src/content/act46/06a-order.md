---
id: wind-order
kind: predict
language: python
title: Follow stacked decorators
system: Alarm wrappers
symbol: controller
scene: console
skills: python-wrappers, reading-code
---

## Briefing

The operator sees two labels around the same alarm. Determine which label appears on the outside and when the underlying reading is requested.

## Objective

Work from the wrapped function outwards. Which label surrounds the other? Type each line exactly as it prints.

## Concept

Writing `@tag` above a function definition binds its name to `tag(function)`. With two decorators the lower decorator wraps the function first. At call time the upper wrapper is entered first and receives the result of the lower wrapper before it finishes.

## Hints

1. Translate the stack into region(tower(read)).
2. The read function prints before either wrapper can build its final string.

## Program

```python
def region(fn):
    def wrapped():
        return "North[" + fn() + "]"
    return wrapped


def tower(fn):
    def wrapped():
        return "T2(" + fn() + ")"
    return wrapped


@region
@tower
def read():
    print("sampling")
    return "8"


print(read())
```

## Output

```text
sampling
North[T2(8)]
```

## Restored

The crew knows which wrapper controls the outer label.
