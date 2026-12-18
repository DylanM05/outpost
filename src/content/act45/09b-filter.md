---
id: dispatch-filter
kind: code
language: python
title: Flag heavy loads in Polars
system: Column engine
symbol: equipment
scene: tests
skills: data-polars
---

## Briefing

Weights arrive as text. A broken scale can put a dash in the same column as valid readings.

## Objective

Write `heavy(frame, limit)`. Return a Polars DataFrame with the original id and an integer kg column, in that order. The input has id and raw. Convert valid integer text in raw to kg. Ignore missing or invalid weights and keep only kg at or above the integer limit. Keep the input order.

## Concept

`pl.col("raw").cast(pl.Int64, strict=False)` converts invalid entries to null. Add the expression with `with_columns`, then filter the resulting table by the new column. A filter retains only rows for which its expression is true. Null comparisons do not pass.

## Setup

```text
python-polars
```

## Hints

1. Use alias to name the converted weight before filtering.
2. The exact limit belongs on the heavy list.

## Starter: guided

```diff
-    valid = frame.with_columns(kg).filter(pl.col("kg") >= limit)
+    # What happens at the weight limit?
+    valid = frame.with_columns(kg).filter(pl.col("kg") > limit)
```

## Starter: standard

```python
import polars as pl


def heavy(frame, limit):
    raw = pl.col("raw")
```

## Starter: challenge

```python
import polars as pl
```

## Checks

```python
import polars as pl
scans = pl.DataFrame({"id":[1,2,3,4],"raw":["-","5","20",None]})
expect("Invalid readings", lambda: get("heavy")(scans, 10).rows(), [(3, 20)])
expect("Exactly five", lambda: get("heavy")(scans, 5).rows(), [(2, 5), (3, 20)])
```

## Hidden checks

```python
expect("No matches", lambda: get("heavy")(scans, 21).shape, (0, 2))
expect("Numeric dtype", lambda: get("heavy")(scans, 0).schema["kg"].is_integer(), True)
```

## Solution

```python
import polars as pl


def heavy(frame, limit):
    kg = pl.col("raw").cast(pl.Int64, strict=False).alias("kg")
    valid = frame.with_columns(kg).filter(pl.col("kg") >= limit)
    return valid.select("id", "kg")
```

## Restored

The load alarm uses numeric weights and ignores disconnected sensors.
