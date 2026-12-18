---
id: dispatch-priority
kind: code
language: python
title: Rank the delivery runs
system: Priority queue board
symbol: instrument
scene: tests
skills: data-frames
---

## Briefing

Dispatch wants the busiest runs first. If two loads tie, the smaller ticket should go first.

## Objective

Write `rank_runs(frame, limit)`. Add total as crates times kg_each. Sort by total descending and then id ascending. Return at most limit rows with every original column plus total. The limit is nonnegative. Return a Pandas DataFrame.

## Concept

Multiplying two Series combines values with matching row labels. `frame.assign(mass=expression)` returns a table with a new column. For a multi-column sort, pass `sort_values` a list of column names and a matching list of booleans for `ascending`. Take the first rows after sorting.

## Setup

```text
python-pandas
```

## Hints

1. Use a vectorized product to derive one total per row.
2. The second direction should put A before B.

## Starter: guided

```diff
-    ordered = loads.sort_values(["total", "id"], ascending=[False, True])
+    # Which way should ticket IDs sort on a tie?
+    ordered = loads.sort_values(["total", "id"], ascending=[False, False])
```

## Starter: standard

```python
import pandas as pd


def rank_runs(frame, limit):
    total = frame["crates"] * frame["kg_each"]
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
loads = D({"id":["B","C","A"],"crates":[2,3,1],"kg_each":[4,4,8]})
expect("Heaviest", lambda: rows(get("rank_runs")(loads, 1)), [{'id': 'C', 'crates': 3, 'kg_each': 4, 'total': 12}])
expect("Tie for second", lambda: rows(get("rank_runs")(loads, 2)), [{'id': 'C', 'crates': 3, 'kg_each': 4, 'total': 12}, {'id': 'A', 'crates': 1, 'kg_each': 8, 'total': 8}])
```

## Hidden checks

```python
expect("No slots", lambda: rows(get("rank_runs")(loads, 0)), [])
expect("Spare slots", lambda: rows(get("rank_runs")(loads.iloc[:1], 9)), [{'id': 'B', 'crates': 2, 'kg_each': 4, 'total': 8}])
```

## Solution

```python
import pandas as pd


def rank_runs(frame, limit):
    loads = frame.assign(total=frame["crates"] * frame["kg_each"])
    ordered = loads.sort_values(["total", "id"], ascending=[False, True])
    return ordered.head(limit)
```

## Restored

The first dispatch run consistently gets the heaviest load.
