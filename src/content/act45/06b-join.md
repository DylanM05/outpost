---
id: dispatch-join
kind: code
language: python
title: Attach route names
system: Manifest ledger
symbol: equipment
scene: tests
skills: data-quality
---

## Briefing

Every manifest should retain all shipments, including those from depots still missing from the route directory.

## Objective

Write `enrich(loads, depots)`. Join loads (id, depot) with depots (depot, route) on depot. The directory has at most one row per depot. Keep the left rows in order and label an unmatched route PENDING. Return id, depot and route. Return a Pandas DataFrame.

## Concept

A left merge keeps every key on the left. An inner merge keeps only matches. Use `loads.merge(depots, on="depot", how="left")` to add columns from the directory. A right-hand key may serve several different loads. Fill missing values using a mapping such as `.fillna({"route": "PENDING"})`.

## Setup

```text
python-pandas
```

## Hints

1. Which input must retain every row?
2. Look for a merge mode that preserves the full left side.

## Starter: guided

```diff
-    joined = loads.merge(depots, how="left", on="depot")
+    # Will an unknown depot still appear?
+    joined = loads.merge(depots, how="inner", on="depot")
```

## Starter: standard

```python
import pandas as pd


def enrich(loads, depots):
    key = "depot"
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
loads = D({"id":[1,2,3],"depot":["A","B","A"]})
routes = D({"depot":["A","C"],"route":["East","South"]})
expect("Known dock", lambda: rows(get("enrich")(loads.iloc[:1], routes)), [{'id': 1, 'depot': 'A', 'route': 'East'}])
expect("New dock", lambda: rows(get("enrich")(loads.iloc[1:2], routes)), [{'id': 2, 'depot': 'B', 'route': 'PENDING'}])
```

## Hidden checks

```python
expect("Repeated route", lambda: rows(get("enrich")(loads, routes)), [{'id': 1, 'depot': 'A', 'route': 'East'}, {'id': 2, 'depot': 'B', 'route': 'PENDING'}, {'id': 3, 'depot': 'A', 'route': 'East'}])
expect("Directory offline", lambda: rows(get("enrich")(loads.iloc[:1], routes.iloc[:0])), [{'id': 1, 'depot': 'A', 'route': 'PENDING'}])
```

## Solution

```python
import pandas as pd


def enrich(loads, depots):
    joined = loads.merge(depots, how="left", on="depot")
    return joined.fillna({"route":"PENDING"})
```

## Restored

New docks stay visible until their routes are confirmed.
