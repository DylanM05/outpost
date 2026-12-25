---
id: wind-state
kind: code
language: python
title: Update one turbine log
system: Anemometer rack
symbol: instrument
scene: tests
skills: functional
---

## Briefing

A technician needs a corrected copy of a turbine log. The live dashboard must keep its original readings even when a reviewer edits the copy.

## Objective

Write `record(log, turbine, speed)`. The log maps turbine names to lists of integer speeds. Return a fresh dictionary with speed appended to the named turbine, creating its list if needed. Every list in the output must be independent of the input. Leave the original unchanged.

## Concept

A pure transformation produces a result from its arguments without changing data visible to the caller. A shallow dictionary copy shares nested lists. Copy each inner list as well. A loop can do it, or a **dictionary comprehension**, which builds a dictionary in one expression: `{name: len(name) for name in names}` maps each name to its length. It is safe to modify a new list that belongs only to the new result.

## Hints

1. Write a new dictionary from log.items().
2. Try adding a value to an untouched turbine in the returned copy.

## Starter: guided

```diff
-    revised = {name: list(values) for name, values in log.items()}
+    # What happens to the untouched lists?
+    revised = {name: values for name, values in log.items()}
```

## Starter: standard

```python
def record(log, turbine, speed):
    revised = {}
    return revised
```

## Starter: challenge

```python

```

## Checks

```python
sample = {"A":[5], "B":[3]}
expect("Append reading", lambda: get("record")(sample, "A", 0), {'A': [5, 0], 'B': [3]})
expect("Independent neighbor", lambda: get("record")(sample,"A",7)["B"] is not sample["B"], True)
```

## Hidden checks

```python
expect("New turbine", lambda: get("record")({}, "C", 2), {'C': [2]})
expect("Original unchanged", lambda: sample, {'A': [5], 'B': [3]})
expect("Every list copied", lambda: get("record")(sample,"X",0)["A"] is not sample["A"], True)
```

## Solution

```python
def record(log, turbine, speed):
    revised = {name: list(values) for name, values in log.items()}
    revised[turbine] = revised.get(turbine, []) + [speed]
    return revised
```

## Restored

Reviewers can annotate the copy without affecting the live display.
