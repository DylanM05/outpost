---
id: dispatch-aggregate
kind: code
language: python
title: Rebuild the depot summary
system: Column engine
symbol: equipment
scene: tests
skills: data-polars
---

## Briefing

The two shifts disagree on the number of receipts. Rebuild the earlier depot report on the Polars engine.

## Objective

Write `depot_report(frame)`. Given a Polars DataFrame of depot and integer kg, return a Polars DataFrame sorted by depot ascending with columns depot, receipts and kg. Count all rows per depot, including rows with null weights. Sum known weights.

## Concept

`frame.group_by("depot").agg(...)` evaluates each expression within a group. `pl.len()` counts rows, while `pl.col("kg").count()` counts only values that are present. `pl.col("kg").sum()` adds known weights. Give the count an alias. Sort after aggregation to make the report deterministic.

## Setup

```text
python-polars
```

## Hints

1. Use a row count even when the scale failed.
2. Call sort on the grouped result, not on the original records.

## Starter: guided

```diff
-        pl.col("kg").sum()
+        # Complete the weight total. One depot can have several receipts.
+        pl.col("kg").first()
```

## Starter: standard

```python
import polars as pl


def depot_report(frame):
    groups = frame.group_by("depot")
```

## Starter: challenge

```python
import polars as pl
```

## Checks

```python
import polars as pl
book = pl.DataFrame({"depot":["B","A","B","B"],"kg":[2,5,None,4]})
expect("Headings", lambda: get("depot_report")(book).columns, ['depot', 'receipts', 'kg'])
expect("Count the unweighed receipt and sum both known weights", lambda: get("depot_report")(book).rows(), [('A', 1, 5), ('B', 3, 6)])
```

## Hidden checks

```python
expect("One value", lambda: get("depot_report")(book.head(1)).rows(), [('B', 1, 2)])
expect("One group", lambda: get("depot_report")(book.with_columns(pl.lit("C").alias("depot"))).rows(), [('C', 4, 11)])
```

## Solution

```python
import polars as pl


def depot_report(frame):
    grouped = frame.group_by("depot").agg(
        pl.len().alias("receipts"),
        pl.col("kg").sum()
    )
    return grouped.sort("depot")
```

## Restored

Both shifts now count receipts the same way.
