---
id: wind-wrap
kind: code
language: python
title: Preserve the sensor interface
system: Alarm wrappers
symbol: controller
scene: tests
skills: python-wrappers
---

## Briefing

The control panel uses each sensor function’s name and documentation as its label and tooltip. A wrapper replaced both with its own details.

## Objective

Write `nonnegative(fn)`. Return a decorator wrapper that forwards every argument to fn exactly once and returns the larger of zero and the numeric result. Keep the original name and docstring. Propagate any exception unchanged.

## Concept

`*args` gathers positional arguments and `**kwargs` gathers named ones. Use the same syntax at the call site to unpack them. Applying `@wraps(fn)` to your inner function copies metadata such as `__name__` and `__doc__` from the wrapped function.

## Hints

1. Apply wraps to the nested function.
2. An identity decorator returns the wrapper unchanged, leaving the wrapper’s own metadata in place.

## Starter: guided

```diff
-    @wraps(fn)
+    # Which decorator copies the sensor metadata?
+    @(lambda wrapper: wrapper)
```

## Starter: standard

```python
from functools import wraps


def nonnegative(fn):
    def wrapped(*args, **kwargs):
        return fn(*args, **kwargs)
    return wrapped
```

## Starter: challenge

```python
from functools import wraps
```

## Checks

```python
def speed(x, *, offset=0):
    """Gust speed."""
    return x+offset
read = get("nonnegative")(speed)
expect("Forward arguments", lambda: (read(3,offset=2),read(-1)), (5,0))
expect("Panel identity",lambda:(read.__name__,read.__doc__),("speed","Gust speed."))
```

## Hidden checks

```python
calls = []
def sensor(*values):
    calls.append(values)
    return sum(values)
expect("Multiple inputs",lambda:get("nonnegative")(sensor)(1,2,3),6)
expect("One sample",lambda:len(calls),1)
def missing():
    raise LookupError("offline")
def propagates():
    try:
        get("nonnegative")(missing)()
    except LookupError as exc:
        return str(exc)
expect("Keep failures",propagates,"offline")
```

## Solution

```python
from functools import wraps


def nonnegative(fn):
    @wraps(fn)
    def wrapped(*args, **kwargs):
        return max(0, fn(*args, **kwargs))
    return wrapped
```

## Restored

The panel shows the original sensor name and its help text.
