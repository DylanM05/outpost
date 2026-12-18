---
id: dispatch-orphans
kind: code
language: python
title: Reconcile missing depots
system: Manifest ledger
symbol: equipment
scene: tests
skills: data-quality
---

## Briefing

One radio report lists active depots. Another lists registered ones. Find which names occur on only one side.

## Objective

Write `unmatched(active, directory)`. Both tables have a depot column containing nonmissing strings. Return a pair of sorted lists of distinct codes. First list active codes absent from the directory, then registered codes with no activity.

## Concept

An outer merge keeps keys from both sides. With `indicator=True` it adds a column called `_merge` containing left_only, right_only or both. Select distinct keys before merging to avoid multiplying repeated rows. Use `sorted` on the selected depot column to get a regular list.

## Setup

```text
python-pandas
```

## Hints

1. Project each input to the depot column and drop duplicates.
2. The second list comes from directory rows with no match.

## Starter: guided

```diff
-    audit = left.merge(right, on="depot", how="outer", indicator=True)
+    # Does the merge retain depots with no activity?
+    audit = left.merge(right, on="depot", how="left", indicator=True)
```

## Starter: standard

```python
import pandas as pd


def unmatched(active, directory):
    left = active[["depot"]].drop_duplicates()
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
def table(codes):
    return pd.DataFrame({"depot":list(codes)},dtype=str)
expect("Only new", lambda: get("unmatched")(table("BAA"),table("A")), (['B'], []))
expect("Only idle", lambda: get("unmatched")(table("B"),table("CBDA")), ([], ['A', 'C', 'D']))
```

## Hidden checks

```python
expect("Neither matched", lambda: get("unmatched")(table("ZZB"),table("AAD")), (['B', 'Z'], ['A', 'D']))
expect("Silent radio", lambda: get("unmatched")(table(""),table("B")), ([], ['B']))
```

## Solution

```python
import pandas as pd


def unmatched(active, directory):
    left = active[["depot"]].drop_duplicates()
    right = directory[["depot"]].drop_duplicates()
    audit = left.merge(right, on="depot", how="outer", indicator=True)
    new = sorted(audit.loc[audit["_merge"] == "left_only", "depot"])
    idle = sorted(audit.loc[audit["_merge"] == "right_only", "depot"])
    return new, idle
```

## Restored

Dispatch has separate lists for new depots and missing reports.
