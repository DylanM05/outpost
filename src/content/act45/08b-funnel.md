---
id: dispatch-funnel
kind: code
language: python
title: Measure successful pickups
system: Return traffic
symbol: controller
scene: tests
skills: data-events
---

## Briefing

A pickup counts only when a visitor checked in first. Reports arrive out of order and people sometimes try more than once.

## Objective

Write `funnel(frame)`. Rows contain user, action and minute. Return (number of distinct users with a checkin, number of those users with a pickup strictly later than at least one of their checkins). Count each user once. Ignore other actions.

## Concept

A funnel counts people reaching successive stages. For each user, compare the first checkin to the last pickup. If the last pickup is later, at least one valid pair exists. `groupby("user")["minute"].min()` produces a Series indexed by user. Reindex the pickup Series to those labels before comparing. Missing pickups then fail the comparison.

## Setup

```text
python-pandas
```

## Hints

1. Filter to the action you need before grouping.
2. An event at the same minute does not establish order.

## Starter: guided

```diff
-    complete = ends.reindex(starts.index) > starts
+    # Do equal times establish the event order?
+    complete = ends.reindex(starts.index) >= starts
```

## Starter: standard

```python
import pandas as pd


def funnel(frame):
    starts = frame.loc[frame["action"] == "checkin"]
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
def log(rows):
    return pd.DataFrame(rows,columns=["user","action","minute"])
expect("Return after checkin", lambda: get("funnel")(log([("A","pickup",5),("A","checkin",2),("A","pickup",1),("B","checkin",6)])), (2, 1))
expect("Simultaneous", lambda: get("funnel")(log([("X","checkin",5),("X","pickup",5)])), (1, 0))
```

## Hidden checks

```python
expect("No start", lambda: get("funnel")(log([("B","pickup",1)])), (0, 0))
expect("Repeated attempts", lambda: get("funnel")(log([("A","pickup",2),("A","checkin",1),("A","checkin",3),("B","checkin",9),("B","pickup",6)])), (2, 1))
```

## Solution

```python
import pandas as pd


def funnel(frame):
    starts = frame.loc[frame["action"] == "checkin"].groupby("user")["minute"].min()
    ends = frame.loc[frame["action"] == "pickup"].groupby("user")["minute"].max()
    complete = ends.reindex(starts.index) > starts
    return len(starts), int(complete.sum())
```

## Restored

The pickup report now counts visitors who actually completed both steps.
