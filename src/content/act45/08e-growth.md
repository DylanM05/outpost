---
id: dispatch-growth
kind: code
language: python
title: Calculate weekly growth
system: Return traffic
symbol: controller
scene: tests
skills: data-events
---

## Briefing

The desk needs changes in weekly visitor traffic. A closed week with zero visits makes the following growth rate undefined.

## Objective

Write `growth(counts)`. The input Series contains nonnegative weekly counts in order. Return a list of fractional changes, each (current minus previous) divided by previous. Use None for the first week and wherever the previous count was zero. Keep a drop to zero as -1.0.

## Concept

`counts.shift(1)` lines each entry up with the prior week and introduces a missing value at the beginning. Mask zero denominators using `previous.where(previous != 0)`. When producing a Python list, convert any missing result to None using `pd.isna`. A rise from 10 to 15 is 0.5.

## Setup

```text
python-pandas
```

## Hints

1. Check the previous count before dividing.
2. A zero numerator and a zero denominator have different meanings.

## Starter: guided

```diff
-    change = (counts - previous) / previous.where(previous != 0)
+    # Which count determines whether division is possible?
+    change = (counts - previous) / previous.where(counts != 0)
```

## Starter: standard

```python
import pandas as pd


def growth(counts):
    previous = counts.shift(1)
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
expect("Normal weeks", lambda: get("growth")(pd.Series([4,6,3])), [None, 0.5, -0.5])
expect("Reopening", lambda: get("growth")(pd.Series([8,0,4])), [None, -1.0, None])
```

## Hidden checks

```python
expect("First report", lambda: get("growth")(pd.Series([0])), [None])
expect("Unchanged", lambda: get("growth")(pd.Series([3,3],index=[8,9])), [None, 0.0])
```

## Solution

```python
import pandas as pd


def growth(counts):
    previous = counts.shift(1)
    change = (counts - previous) / previous.where(previous != 0)
    return [None if pd.isna(x) else float(x) for x in change]
```

## Restored

The desk marks reopening weeks as undefined while reporting genuine declines.
