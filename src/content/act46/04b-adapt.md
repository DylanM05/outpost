---
id: wind-adapt
kind: code
language: python
title: Adapt a batch reader
system: Calibration bench
symbol: controller
scene: tests
skills: python-wrappers
---

## Briefing

The tower software accepts functions that operate on a batch. A technician supplied a conversion for just one reading.

## Objective

Write `lift(convert)`. Return a function that takes an iterable of readings and returns a list of converted values. Convert every element once in input order, including zero. Each call should return a fresh list. Accept generators.

## Concept

A higher-order function can change the kind of input another function accepts. The lifted call handles traversal. The original conversion only needs to understand one value. A list comprehension such as `[abs(n) for n in numbers]` builds a new list by calling a function on each item. Keeping traversal inside the returned function makes the adapter reusable with new batches.

## Hints

1. Capture the supplied function inside a nested definition.
2. There is no filtering step. A calm reading still needs conversion.

## Starter: guided

```diff
-        return [convert(value) for value in values]
+        # Does zero still need conversion?
+        return [convert(value) for value in values if value]
```

## Starter: standard

```python
def lift(convert):
    def batch(values):
        return list(values)
    return batch
```

## Starter: challenge

```python

```

## Checks

```python
expect("Ordinary readings", lambda: get("lift")(abs)([-1,2]), [1, 2])
expect("A calm day", lambda: get("lift")(lambda x:x+10)(iter([0,3])), [10, 13])
```

## Hidden checks

```python
batch = get("lift")(str)
expect("Consecutive batches", lambda:(batch([3]),batch([4])), (["3"],["4"]))
check("Fresh empty results", lambda: batch([]) is not batch([]))
```

## Solution

```python
def lift(convert):
    def batch(values):
        return [convert(value) for value in values]
    return batch
```

## Restored

One conversion now works for a live sensor and a batch import.
