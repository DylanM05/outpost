---
id: dispatch-summary
kind: code
language: python
title: Summarize depot traffic
system: Freight accounts
symbol: instrument
scene: tests
skills: data-models
---

## Briefing

Dispatch needs the count of receipts and total weight per depot. Some receipts have no weight yet.

## Objective

Write `summary(frame)`. Group by depot. Return one row per depot in ascending order with columns depot, receipts and kg. Count every row, including missing weights. Sum known weights, using zero if all weights are missing. Depot names are present. Return a Pandas DataFrame.

## Concept

`groupby("depot", as_index=False)` keeps the grouping key in an ordinary column. Named aggregations look like `.agg(peak=("kg", "max"))`. The size aggregation includes every row. The count aggregation skips null values in its selected column.

## Setup

```text
python-pandas
```

## Hints

1. Use named aggregations for both output columns.
2. Count receipts even when the weight is unknown.

## Starter: guided

```diff
-        receipts=("kg", "size"),
+        # What happens to a receipt with a missing weight?
+        receipts=("kg", "count"),
```

## Starter: standard

```python
import pandas as pd


def summary(frame):
    groups = frame.groupby("depot", as_index=False)
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
def rows(frame):
    if not isinstance(frame, pd.DataFrame):
        raise TypeError("Return a Pandas DataFrame.")
    return frame.to_dict("records")
D = pd.DataFrame
book = D({"depot":["B","A","B"],"kg":[2,5,None]})
expect("Sorted depots", lambda: rows(get("summary")(book.iloc[:2])), [{'depot': 'A', 'receipts': 1, 'kg': 5}, {'depot': 'B', 'receipts': 1, 'kg': 2}])
expect("Unweighed receipt", lambda: rows(get("summary")(book)), [{'depot': 'A', 'receipts': 1, 'kg': 5}, {'depot': 'B', 'receipts': 2, 'kg': 2}])
```

## Hidden checks

```python
expect("Unknown weights", lambda: rows(get("summary")(book.iloc[2:])), [{'depot': 'B', 'receipts': 1, 'kg': 0}])
expect("One depot", lambda: rows(get("summary")(book.assign(depot="X"))), [{'depot': 'X', 'receipts': 3, 'kg': 7}])
```

## Solution

```python
import pandas as pd


def summary(frame):
    return frame.groupby("depot", as_index=False).agg(
        receipts=("kg", "size"),
        kg=("kg", "sum")
    )
```

## Restored

Each depot can see how many receipts contributed to the report.
