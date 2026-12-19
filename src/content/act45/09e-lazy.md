---
id: dispatch-lazy
kind: code
language: python
title: Prepare a deferred query
system: Column engine
symbol: equipment
scene: tests
skills: data-polars
---

## Briefing

The shift lead wants to add another condition before calculating the final report. Hand over a query they can extend.

## Objective

Write `plan(frame, minimum)`. From a Polars DataFrame of depot and kg, build and return a LazyFrame. Keep rows with kg at least minimum before summing kg by depot. Sort by depot ascending and return only depot and kg. The caller will collect the result.

## Concept

`frame.lazy()` starts a plan. Methods such as `filter` and `group_by` add operations to the plan. `.explain()` shows the plan and `.collect()` runs it. Returning the plan lets a caller add expressions before execution. Filtering individual tickets and filtering group totals answer different questions.

## Setup

```text
python-polars
```

## Hints

1. Apply the weight threshold before grouping.
2. Leave collect to the caller.

## Starter: guided

```diff
-            .filter(pl.col("kg") >= minimum)
-            .group_by("depot").agg(pl.col("kg").sum())
+            .group_by("depot").agg(pl.col("kg").sum())
+            # Should two small parcels qualify together?
+            .filter(pl.col("kg") >= minimum)
```

## Starter: standard

```python
import polars as pl


def plan(frame, minimum):
    query = frame.lazy()
```

## Starter: challenge

```python
import polars as pl
```

## Checks

```python
import polars as pl
book = pl.DataFrame({"depot":["B","A","B","C","C"],"kg":[8,5,3,3,3]})
expect("Deferred plan", lambda: isinstance(get("plan")(book, 5), pl.LazyFrame), True)
expect("Filter before summing", lambda: get("plan")(book,5).collect().rows(), [('A', 5), ('B', 8)])
```

## Hidden checks

```python
expect("More filters", lambda: get("plan")(book,2).filter(pl.col("kg") > 9).collect().rows(), [('B', 11)])
expect("No matches", lambda: get("plan")(book,50).collect().shape, (0, 2))
```

## Solution

```python
import polars as pl


def plan(frame, minimum):
    return (frame.lazy()
            .filter(pl.col("kg") >= minimum)
            .group_by("depot").agg(pl.col("kg").sum())
            .sort("depot"))
```

## Restored

The shift lead can extend the report before running it.
