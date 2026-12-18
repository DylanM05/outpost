---
id: dispatch-bins
kind: code
language: python
title: Choose lifting equipment
system: Priority queue board
symbol: instrument
scene: tests
skills: data-frames
---

## Briefing

Three teams share a loading dock. The crane operator needs to know which loads exceed the smaller lifts.

## Objective

Write `equipment(kg)`. Given a Series of nonnegative weights, return a list of strings. Use hand for weights below 5, cart for weights from 5 up to but excluding 20 and crane for everything from 20 onward. Keep input order.

## Concept

`pd.cut` assigns values to intervals described by edges. Three labels need four edges. With `right=False`, the left edge belongs to the interval and the right edge belongs to the next one. Use `float("inf")` as the last edge and convert the result with `.tolist()`.

## Setup

```text
python-pandas
```

## Hints

1. The first edge is zero. Include both boundary values in the higher band.
2. Check which label is attached to the interval starting at 20.

## Starter: guided

```diff
-    bands = pd.cut(kg, edges, labels=["hand", "cart", "crane"], right=False)
+    # Which endpoint belongs to each band?
+    bands = pd.cut(kg, edges, labels=["hand", "cart", "crane"], right=True)
```

## Starter: standard

```python
import pandas as pd


def equipment(kg):
    labels = ["hand", "cart", "crane"]
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
expect("Inside bands", lambda: get("equipment")(pd.Series([2,12,80])), ['hand', 'cart', 'crane'])
expect("Exact cutoffs", lambda: get("equipment")(pd.Series([5,20])), ['cart', 'crane'])
```

## Hidden checks

```python
expect("Empty load", lambda: get("equipment")(pd.Series([0,4.99,19.9,4000])), ['hand', 'hand', 'cart', 'crane'])
expect("No loads", lambda: get("equipment")(pd.Series([],dtype=float)), [])
```

## Solution

```python
import pandas as pd


def equipment(kg):
    edges = [0, 5, 20, float("inf")]
    bands = pd.cut(kg, edges, labels=["hand", "cart", "crane"], right=False)
    return bands.tolist()
```

## Restored

Hand crews, carts and cranes each receive their own assignments.
