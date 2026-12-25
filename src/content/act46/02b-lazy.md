---
id: wind-lazy
kind: code
language: python
title: Process the live feed
system: Gust sampler
symbol: equipment
scene: tests
skills: functional
---

## Briefing

An open feed may never finish. Return an iterator that can produce a single calibrated gust without consuming the rest.

## Objective

Write `stream(values, accept, convert)`. Return a lazy iterator that keeps values accepted by the predicate and applies convert only to those values. Preserve order and duplicates. Consume no values before the caller requests one.

## Concept

`filter(predicate, iterable)` yields only accepted elements. `map(function, iterable)` transforms one requested element at a time. Both are lazy in Python 3. A function containing `yield` is lazy too. Calling it returns an iterator, and each request runs the body as far as the next `yield`:

```python
def doubled(values):
    for value in values:
        yield value * 2
```

Building a list in the middle would exhaust even the readings that the caller never requests.

## Hints

1. Start by filtering the original values.
2. Is an intermediate list necessary before map can run?

## Starter: guided

```diff
-    accepted = filter(accept, values)
+    # When is the first reading requested?
+    accepted = list(filter(accept, values))
```

## Starter: standard

```python
def stream(values, accept, convert):
    accepted = filter(accept, values)
```

## Starter: challenge

```python

```

## Checks

```python
expect("Keep repeats", lambda: list(get("stream")([2,-1,2], lambda x: x>0, lambda x: x+3)), [5,5])
seen = []
def incoming():
    for x in [-1,0,3,5]:
        seen.append(x)
        yield x
def sample():
    values = get("stream")(incoming(), lambda x: x>0, lambda x: 6//x)
    before = list(seen)
    first = next(values)
    return before, first, seen
expect("Pull just one", sample, ([],2,[-1,0,3]))
```

## Hidden checks

```python
expect("No matches", lambda: list(get("stream")([0],bool,lambda x:1/x)), [])
expect("Transform after filtering", lambda: list(get("stream")([1,2,3],lambda x:x%2,lambda x:x*2)), [2,6])
```

## Solution

```python
def stream(values, accept, convert):
    accepted = filter(accept, values)
    return map(convert, accepted)
```

## Restored

The display can request a single gust while the tower keeps streaming.
