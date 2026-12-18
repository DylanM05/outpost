---
id: dispatch-retain
kind: code
language: python
title: Count returning visitors
system: Return traffic
symbol: controller
scene: tests
skills: data-events
---

## Briefing

The depot manager wants to know how many new visitors returned exactly one week later. Three scans by one visitor should still count once.

## Objective

Write `retention(frame)`. Rows have user, cohort and age. For each cohort, return the fraction of distinct members seen at age 1. Return a dictionary keyed by integer cohort. Every member appears at age 0. Include cohorts with no returns as 0.0. Empty input gives an empty dictionary.

## Concept

Group by cohort and call `nunique()` on the user column to count people. Compute the numerator on just the rows with age 1. Align this smaller Series to the denominator with `.reindex(total.index, fill_value=0)` before dividing. This preserves cohorts even when no one came back.

## Setup

```text
python-pandas
```

## Hints

1. The denominator includes everyone who joined.
2. A second visit in week two does not count as a week-one return.

## Starter: guided

```diff
-    returns = frame.loc[frame["age"] == 1]
+    # Which exact week are we measuring?
+    returns = frame.loc[frame["age"] >= 1]
```

## Starter: standard

```python
import pandas as pd


def retention(frame):
    total = frame.groupby("cohort")["user"].nunique()
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
visits = pd.DataFrame({"user":["A","B","A","A","C","C"],"age":[0,0,1,1,0,2],"cohort":[3,3,3,3,4,4]})
expect("Repeated visits", lambda: get("retention")(visits.iloc[:4]), {3: 0.5})
expect("Skipped week", lambda: get("retention")(visits), {3: 0.5, 4: 0.0})
```

## Hidden checks

```python
expect("No data", lambda: get("retention")(visits.iloc[:0]), {})
expect("Everyone came back", lambda: get("retention")(visits.iloc[[0,2]]), {3: 1.0})
```

## Solution

```python
import pandas as pd


def retention(frame):
    total = frame.groupby("cohort")["user"].nunique()
    returns = frame.loc[frame["age"] == 1]
    kept = returns.groupby("cohort")["user"].nunique()
    return (kept.reindex(total.index, fill_value=0) / total).to_dict()
```

## Restored

The manager can compare return rates without overcounting frequent visitors.
