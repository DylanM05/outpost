---
id: wind-tree
kind: code
language: python
title: Transform nested tower readings
system: Nested telemetry
symbol: instrument
scene: calls
skills: functional, recursion
---

## Briefing

Each relay groups readings under its own branch. Preserve the branch structure while applying the same conversion to every reading.

## Objective

Write `map_tree(tree, convert)`. A tree is an integer or a list of trees. Recursively return a new tree with convert applied once per integer from left to right. Preserve empty branches. Leave the original unchanged.

## Concept

Define the operation for one integer first. For a list, each child follows the same rule as the parent, so call your own function with the child and the same conversion. A comprehension builds a new list and naturally handles an empty branch.

## Hints

1. Use isinstance(tree, list) to identify a branch.
2. An empty list is still a branch.

## Starter: guided

```diff
-    if isinstance(tree, list):
+    # What should happen to an empty branch?
+    if isinstance(tree, list) and tree:
```

## Starter: standard

```python
def map_tree(tree, convert):
    if isinstance(tree, int):
        return convert(tree)
```

## Starter: challenge

```python

```

## Checks

```python
expect_recursive("Single reading", "map_tree", (4, lambda x:x+1), 5, recurse=False)
expect_recursive("Empty relay", "map_tree", ([1,[],[0]], lambda x:x+1), [2,[],[1]])
```

## Hidden checks

```python
source = [[3],1,[2,3]]
seen = []
def observe(x):
    seen.append(x)
    return x*2
expect_recursive("Nested conversion", "map_tree", (source, observe), [[6],2,[4,6]])
expect("Left to right", lambda: seen, [3,1,2,3])
expect("Unchanged inputs", lambda: source, [[3],1,[2,3]])
```

## Solution

```python
def map_tree(tree, convert):
    if isinstance(tree, list):
        return [map_tree(child, convert) for child in tree]
    return convert(tree)
```

## Restored

The dashboard can match each calibrated value to its original branch.
