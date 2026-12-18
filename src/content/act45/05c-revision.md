---
id: dispatch-revision
kind: code
language: python
title: Apply the latest correction
system: Correction desk
symbol: controller
scene: tests
skills: data-quality
---

## Briefing

The radio repeats old transmissions. The most recent revision of each ticket carries its authoritative weight.

## Objective

Write `current(frame)`. Each row has id, integer rev and kg. For each id keep the highest revision. If revisions tie, keep the last arrival in input order. Return all original columns ordered by id ascending. Return a Pandas DataFrame.

## Concept

A stable sort keeps tied rows in their original order. Sort on a single column using `kind="stable"`, then `drop_duplicates(subset=["id"], keep="last")`. Duplicate detection considers only the selected keys. Finally put the surviving tickets in report order.

## Setup

```text
python-pandas
```

## Hints

1. An old revision arriving late must lose to a newer one.
2. Preserve arrival order among equal revisions so the last one wins.

## Starter: guided

```diff
-    latest = ordered.drop_duplicates(subset=["id"], keep="last")
+    # Which revision comes last after sorting?
+    latest = ordered.drop_duplicates(subset=["id"], keep="first")
```

## Starter: standard

```python
import pandas as pd


def current(frame):
    ordered = frame.sort_values("rev", kind="stable")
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
slips = D({"id":["B","A","B"],"rev":[3,1,2],"kg":[7,4,1]})
expect("Distinct tickets", lambda: rows(get("current")(slips.iloc[:2])), [{'id': 'A', 'rev': 1, 'kg': 4}, {'id': 'B', 'rev': 3, 'kg': 7}])
expect("Late old transmission", lambda: rows(get("current")(slips)), [{'id': 'A', 'rev': 1, 'kg': 4}, {'id': 'B', 'rev': 3, 'kg': 7}])
```

## Hidden checks

```python
expect("Same revision", lambda: rows(get("current")(slips.assign(rev=2))), [{'id': 'A', 'rev': 2, 'kg': 4}, {'id': 'B', 'rev': 2, 'kg': 1}])
expect("Empty batch", lambda: rows(get("current")(slips.iloc[:0])), [])
```

## Solution

```python
import pandas as pd


def current(frame):
    ordered = frame.sort_values("rev", kind="stable")
    latest = ordered.drop_duplicates(subset=["id"], keep="last")
    return latest.sort_values("id")
```

## Restored

Each ticket now contributes one authoritative weight.
