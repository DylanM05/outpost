---
id: wind-partial
kind: code
language: python
title: Bind a station name
system: Threshold dial
symbol: equipment
scene: tests
skills: functional, python-wrappers
---

## Briefing

The logging library expects a station name, a reading and optional keyword settings. Operators want to supply the name once while keeping the other arguments available.

## Objective

Write `bind_station(write, station)`. Return a callable that passes station as the first positional argument to write, followed by all arguments and keyword settings supplied later. Return the original result. Leave write uncalled until then.

## Concept

Partial application fixes some arguments of an existing function while leaving the rest of its calling convention intact. `functools.partial(fn, value)` binds a leading positional argument. Unlike the three stages of the previous lesson, the resulting function can still accept several arguments at once.

## Hints

1. Use partial with the callable first and the fixed value second.
2. Preserve optional keyword settings such as unit.

## Starter: guided

```diff
-    return partial(write, station)
+    # Where did keyword settings go?
+    return lambda *args, **kwargs: write(station, *args)
```

## Starter: standard

```python
from functools import partial


def bind_station(write, station):
    return write
```

## Starter: challenge

```python
from functools import partial
```

## Checks

```python
def label(name, value, unit="m/s"):
    return name, value, unit
expect("Default units", lambda: get("bind_station")(label, "S")(4), ('S', 4, 'm/s'))
expect("Override units", lambda: get("bind_station")(label, "N")(0,unit="kn"), ('N', 0, 'kn'))
```

## Hidden checks

```python
expect("Many arguments", lambda: get("bind_station")(lambda *args: args, "F")(2,1), ('F', 2, 1))
expect("Only station", lambda: get("bind_station")(str.upper,"bay")(), 'BAY')
```

## Solution

```python
from functools import partial


def bind_station(write, station):
    return partial(write, station)
```

## Restored

The log can use a fixed station with any supported unit.
