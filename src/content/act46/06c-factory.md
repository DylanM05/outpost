---
id: wind-factory
kind: code
language: python
title: Configure a range decorator
system: Alarm wrappers
symbol: controller
scene: tests
skills: python-wrappers
---

## Briefing

Every sensor model has its own measurable interval. The operator wants a reusable decorator that screens impossible readings.

## Objective

Write `within(low, high)`. Return a decorator for numeric sensor functions. The decorated callable passes all arguments through once, returns the original result inside the inclusive interval and returns None outside it. Preserve the function name with wraps. Assume low is at most high.

## Concept

A decorator factory has three layers. The first captures configuration, the second receives the function, and the third handles each call. Writing `@within(0, 80)` above a definition first evaluates `within(0, 80)` to get the decorator. Store the reading once before comparing it with the limits.

## Hints

1. Return the wrapper from the decorator, then return the decorator from within.
2. Both endpoints are valid sensor readings.

## Starter: guided

```diff
-            return value if low <= value <= high else None
+            # Does the maximum reading still fit?
+            return value if low <= value < high else None
```

## Starter: standard

```python
from functools import wraps


def within(low, high):
    def decorate(fn):
        return fn
    return decorate
```

## Starter: challenge

```python
from functools import wraps
```

## Checks

```python
@get("within")(0,10)
def sensor(x, shift=0):
    return x+shift
expect("Outside and inside",lambda:(sensor(-1),sensor(0),sensor(4),sensor(11)),(None,0,4,None))
expect("Upper edge",lambda:sensor(8,shift=2),10)
```

## Hidden checks

```python
calls = []
@get("within")(-2,-2)
def narrow(x):
    calls.append(x)
    return x
expect("Single allowed value",lambda:(narrow(-2),narrow(-3)),(-2,None))
expect("Once per request",lambda:calls,[-2,-3])
expect("Keep identity",lambda:narrow.__name__,"narrow")
```

## Solution

```python
from functools import wraps


def within(low, high):
    def decorate(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            value = fn(*args, **kwargs)
            return value if low <= value <= high else None
        return wrapped
    return decorate
```

## Restored

Each model now screens readings against its own limits.
