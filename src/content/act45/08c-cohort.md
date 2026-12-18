---
id: dispatch-cohort
kind: code
language: python
title: Assign a first-visit cohort
system: Return traffic
symbol: controller
scene: tests
skills: data-events
---

## Briefing

The outreach team wants to follow new visitors from the week they first appeared, even when their first scan arrived late.

## Objective

Write `cohorts(frame)`. The input contains user and integer week, possibly unsorted. Preserve the original rows and append cohort, the user’s earliest week, and age, the number of weeks since that first visit. Keep repeated visits. Return a Pandas DataFrame.

## Concept

People with the same first week form a cohort. `groupby("user")["week"].transform("min")` returns one value per original row and preserves the index. A plain aggregation would produce one row per user. Calculate age from the week number so gaps count as elapsed time.

## Setup

```text
python-pandas
```

## Hints

1. Compute the earliest week for each person across all visits.
2. The first row you received may represent a later visit.

## Starter: guided

```diff
-    first = frame.groupby("user")["week"].transform("min")
+    # Is the first arrival the earliest visit?
+    first = frame.groupby("user")["week"].transform("first")
```

## Starter: standard

```python
import pandas as pd


def cohorts(frame):
    weeks = frame.groupby("user")["week"]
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
visits = D({"user":["M","P","M"],"week":[4,2,1]},index=[8,1,9])
expect("Different visitors", lambda: rows(get("cohorts")(visits.iloc[:2])), [{'user': 'M', 'week': 4, 'cohort': 4, 'age': 0}, {'user': 'P', 'week': 2, 'cohort': 2, 'age': 0}])
expect("Backfilled visit", lambda: rows(get("cohorts")(visits.iloc[[0,2]])), [{'user': 'M', 'week': 4, 'cohort': 1, 'age': 3}, {'user': 'M', 'week': 1, 'cohort': 1, 'age': 0}])
```

## Hidden checks

```python
expect("Repeat week", lambda: rows(get("cohorts")(visits.iloc[[1,1]])), [{'user': 'P', 'week': 2, 'cohort': 2, 'age': 0}, {'user': 'P', 'week': 2, 'cohort': 2, 'age': 0}])
expect("Empty input", lambda: rows(get("cohorts")(visits.iloc[:0])), [])
```

## Solution

```python
import pandas as pd


def cohorts(frame):
    first = frame.groupby("user")["week"].transform("min")
    return frame.assign(cohort=first, age=frame["week"] - first)
```

## Restored

Each visit carries the week its visitor joined.
