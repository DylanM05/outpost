---
id: dispatch-unknown
kind: code
language: python
title: Separate missing loads from zero
system: Correction desk
symbol: controller
scene: tests
skills: data-quality
---

## Briefing

A scale reports weights as strings, sometimes leaving a blank or an error message. Dispatch needs both a usable total and a count of unreadable measurements.

## Objective

Write `audit(values)`. Given a Pandas Series of nonnegative integer strings, missing values and nonnumeric error text, return (sum of readable weights, number of unreadable entries) as Python integers. A recorded zero is readable. An all-missing batch totals zero.

## Concept

`pd.to_numeric(values, errors="coerce")` converts invalid text to a missing value. `.isna()` flags missing entries. Sum that boolean mask to count them. A Series sum skips missing entries by default. Filling every gap with zero first would erase the evidence of a faulty scale.

## Setup

```text
python-pandas
```

## Hints

1. Count missing entries after conversion.
2. A falsey weight is not necessarily missing.

## Starter: guided

```diff
-    return int(kg.sum()), int(kg.isna().sum())
+    # Would this flag a real zero?
+    return int(kg.sum()), int(kg.fillna(0).eq(0).sum())
```

## Starter: standard

```python
import pandas as pd


def audit(values):
    kg = pd.to_numeric(values, errors="coerce")
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
expect("Disconnected scale", lambda: get("audit")(pd.Series(["3",None,"ERR","2"])), (5, 2))
expect("Empty crate", lambda: get("audit")(pd.Series(["0", "", "1"])), (1, 1))
```

## Hidden checks

```python
expect("No readable entries", lambda: get("audit")(pd.Series(["?", None])), (0, 2))
expect("Spaced integers", lambda: get("audit")(pd.Series([" 10 ","05"])), (15, 0))
```

## Solution

```python
import pandas as pd


def audit(values):
    kg = pd.to_numeric(values, errors="coerce")
    return int(kg.sum()), int(kg.isna().sum())
```

## Restored

The weight report includes a separate count of scale errors.
