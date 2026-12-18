---
id: wind-fold
kind: code
language: python
title: Fold a sequence of corrections
system: Gust sampler
symbol: equipment
scene: tests
skills: functional
---

## Briefing

The controller starts with a reading and receives a sequence of calibration functions. Their sequence matters.

## Objective

Write `correct(initial, changes)`. Return the value obtained by applying each one-argument function in changes to the previous result, left to right. For an empty iterable return initial. Accept a one-shot iterator.

## Concept

`functools.reduce(step, iterable, initial)` carries a running value across the elements. The step takes the accumulated value first and the next item second. Here that next item is a function. Reducing an empty sequence returns the initial value if you supplied one.

## Hints

1. Call the next function on the accumulated reading.
2. A later correction must see the previous result.

## Starter: guided

```diff
-    return reduce(lambda value, change: change(value), changes, initial)
+    # Which value should the next adjustment see?
+    return reduce(lambda value, change: change(initial), changes, initial)
```

## Starter: standard

```python
from functools import reduce


def correct(initial, changes):
    return initial
```

## Starter: challenge

```python
from functools import reduce
```

## Checks

```python
expect("No corrections", lambda: get("correct")(7,[]), 7)
expect("Offset before scaling", lambda: get("correct")(3,[lambda x:x+4,lambda x:x*2]), 14)
```

## Hidden checks

```python
expect("One pass", lambda: get("correct")(8,iter([lambda x:x//2,lambda x:x-3])), 1)
expect("String adjustments", lambda: get("correct")("x",[str.upper,lambda s:s+"!"]), 'X!')
```

## Solution

```python
from functools import reduce


def correct(initial, changes):
    return reduce(lambda value, change: change(value), changes, initial)
```

## Restored

The controller applies the complete calibration chain in order.
