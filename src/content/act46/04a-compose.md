---
id: wind-compose
kind: code
language: python
title: Connect two calibrators
system: Calibration bench
symbol: controller
scene: tests
skills: python-wrappers
---

## Briefing

The first controller removes an offset. The second converts units. Operators want one callable they can reuse on every reading.

## Objective

Write `compose(outer, inner)`. Return a function of one value that calls inner first, then calls outer on that result. Neither supplied callable should run until the returned function receives a value.

## Concept

Composition turns two stages into one new function. In `str(abs(-3))` the call closest to the value executes first. A nested function can save references to both stages for the next reading. Returning the nested function postpones execution.

## Hints

1. Your outer function returns a callable, not a result for a particular reading.
2. Pick a pair of operations whose order matters, such as adding and then multiplying.

## Starter: guided

```diff
-        return outer(inner(value))
+        # Which function is closest to the raw reading?
+        return inner(outer(value))
```

## Starter: standard

```python
def compose(outer, inner):
    def apply(value):
        return value
    return apply
```

## Starter: challenge

```python

```

## Checks

```python
expect("Two offsets", lambda: get("compose")(lambda x:x+3,lambda x:x+1)(4), 8)
expect("Offset then scale", lambda: get("compose")(lambda x:x*2,lambda x:x+1)(4), 10)
```

## Hidden checks

```python
calls = []
def first(x):
    calls.append("raw")
    return x+1
def last(x):
    calls.append("display")
    return str(x)
fn = get("compose")(last,first)
expect("Wait for input", lambda: list(calls), [])
expect("Reuse the function", lambda: [fn(2),fn(6)], ["3","7"])
expect("Exactly once per step",lambda: calls,["raw","display"]*2)
```

## Solution

```python
def compose(outer, inner):
    def apply(value):
        return outer(inner(value))
    return apply
```

## Restored

The controls expose a reusable conversion with the intended order.
