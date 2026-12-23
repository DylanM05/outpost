---
id: wind-selector
kind: code
language: python
title: Select a conversion by name
system: Gust sampler
symbol: equipment
scene: tests
skills: functional
---

## Briefing

Each tower chooses its own calibration from the registered functions. The sampler needs the conversion itself before any data arrives.

## Objective

Write `select(registry, name, default)`. Return the function stored under name, or the supplied default function for an unknown name. Never call either function during selection.

## Concept

A dictionary can hold functions, just as it holds strings. Returning `functions[key]` gives the caller a value it can invoke later. Adding parentheses would invoke it immediately.

A **lambda** is a small function written as one expression, without a name of its own. `lambda x: x * 2` takes `x` and returns `x * 2`, just like a `def` with one `return` line. You will see them throughout the wind farm.

Use the second argument to `dict.get` to supply the fallback value.

## Hints

1. The default is already a function.
2. Test identity with is to see if the original callable came back.

## Starter: guided

```diff
-    return registry.get(name, default)
+    # Which callable handles an unknown instrument?
+    return registry.get(name, None)
```

## Starter: standard

```python
def select(registry, name, default):
    return default
```

## Starter: challenge

```python

```

## Checks

```python
scale = lambda x: x*2
spare = lambda x: x
expect("Known model", lambda: get("select")({"A": scale}, "A", spare) is scale, True)
expect("Unknown model", lambda: get("select")({}, "B", spare) is spare, True)
```

## Hidden checks

```python
expect("Callable later", lambda: get("select")({"B": scale},"B",spare)(6), 12)
expect("Original fallback", lambda: get("select")({}, "Z", spare)(7), 7)
```

## Solution

```python
def select(registry, name, default):
    return registry.get(name, default)
```

## Restored

Each tower can choose its conversion before the blades start.
