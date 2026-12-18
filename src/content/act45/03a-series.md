---
id: dispatch-series
kind: code
language: python
title: Label the cargo weights
system: Dispatch register
symbol: controller
scene: tests
skills: data-frames
---

## Briefing

The register shows a list of weights with no way to tell which dock supplied each one.

## Objective

Write `weights(codes, kg)`. Return a Pandas Series named kg whose values are the integer weights and whose index contains the corresponding depot codes in order. The two lists have equal length. Repeated codes represent distinct deliveries.

## Concept

Outpost includes Pandas. Import it as `pd`. A Series is a single column of values with labels called an index. For example, `pd.Series([4, 8], index=["L", "M"], name="trips")` gives each number a label and the column a name. Two values can have the same label. A dictionary would lose one of them.

## Setup

```text
python-pandas
```

## Hints

1. Pass the weights as data and the codes as index.
2. Use the exact requested column name.

## Starter: guided

```diff
-    return pd.Series(kg, index=codes, name="kg")
+    # What heading does the register expect?
+    return pd.Series(kg, index=codes, name="weight")
```

## Starter: standard

```python
import pandas as pd


def weights(codes, kg):
    return pd.Series(kg)
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
expect("Values and labels", lambda: list(get("weights")(["B","A"], [9,3]).items()), [('B', 9), ('A', 3)])
expect("Column heading", lambda: get("weights")(["B"], [9]).name, 'kg')
```

## Hidden checks

```python
expect("Repeated depot", lambda: list(get("weights")(["Z","Z"], [0,3]).items()), [('Z', 0), ('Z', 3)])
expect("Empty series", lambda: isinstance(get("weights")([],[]), pd.Series) and get("weights")([],[]).empty, True)
```

## Solution

```python
import pandas as pd


def weights(codes, kg):
    return pd.Series(kg, index=codes, name="kg")
```

## Restored

Every weight now travels with its depot code.
