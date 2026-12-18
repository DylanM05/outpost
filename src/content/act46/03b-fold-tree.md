---
id: wind-fold-tree
kind: code
language: python
title: Combine substation totals
system: Nested telemetry
symbol: instrument
scene: calls
skills: functional, recursion
---

## Briefing

Some sites transmit empty branches. A reusable summary must handle empty groups and must also work when the combining rule changes.

## Objective

Write `fold_tree(tree, combine, initial)`. Recursively reduce a nested list of integers. A single integer returns itself. Start every list at initial and combine its folded children in order using combine(total, child_result). An empty list returns initial.

## Concept

Each recursive call summarizes a smaller subtree. The parent receives just one result from each child. A sum can hide the distinction between grouping and flattening. A nonzero starting value, or a combining rule such as subtraction, makes group boundaries observable.

## Hints

1. The accumulator belongs to one list.
2. Use the caller’s initial value at every depth.

## Starter: guided

```diff
-    total = initial
+    # Who chooses the start for each branch?
+    total = 0
```

## Starter: standard

```python
def fold_tree(tree, combine, initial):
    if isinstance(tree, int):
        return tree
    return initial
```

## Starter: challenge

```python

```

## Checks

```python
expect_recursive("Total power", "fold_tree", ([1,[2,3]],lambda a,b:a+b,0), 6)
expect_recursive("Product with empty group", "fold_tree", ([2,[],[3]],lambda a,b:a*b,1), 6)
```

## Hidden checks

```python
expect_recursive("Preserve nesting", "fold_tree", ([2,[3,4]],lambda a,b:a-b,10), 5)
expect_recursive("Single turbine", "fold_tree", (4,max,10), 4, recurse=False)
expect_recursive("No turbines", "fold_tree", ([],max,-1), -1, recurse=False)
```

## Solution

```python
def fold_tree(tree, combine, initial):
    if isinstance(tree, int):
        return tree
    total = initial
    for child in tree:
        total = combine(total, fold_tree(child, combine, initial))
    return total
```

## Restored

Relay branches can now report sums, products and other summaries with the same traversal.
