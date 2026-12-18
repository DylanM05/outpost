---
id: dispatch-route
kind: code
language: python
title: Select ready departures
system: Priority queue board
symbol: instrument
scene: tests
skills: data-frames
---

## Briefing

The forklift queue should contain ready shipments heavy enough to require a lift.

## Objective

Write `queue(frame, minimum)`. Keep rows where ready is True and kg is at least minimum. Return only id and kg, in that column order and original row order. Return a Pandas DataFrame.

## Concept

Comparing an entire column with a scalar gives one boolean per row. Combine two such masks with `&`, placing comparisons in parentheses. Python’s `and` would ask for the truth of a whole column. `frame.loc[mask, ["id", "kg"]]` selects matching rows and the listed columns together.

## Setup

```text
python-pandas
```

## Hints

1. Use the boolean ready column directly.
2. A shipment at the threshold qualifies.

## Starter: guided

```diff
-    mask = frame["ready"] & (frame["kg"] >= minimum)
+    # Does a load exactly at the limit qualify?
+    mask = frame["ready"] & (frame["kg"] > minimum)
```

## Starter: standard

```python
import pandas as pd


def queue(frame, minimum):
    ready = frame["ready"]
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
sample = D({"kg":[8,10,4], "ready":[True,False,True], "id":["Z","B","A"]},index=[12,5,2])
expect("Pending crate", lambda: rows(get("queue")(sample, 6)), [{'id': 'Z', 'kg': 8}])
expect("At the limit", lambda: rows(get("queue")(sample, 4)), [{'id': 'Z', 'kg': 8}, {'id': 'A', 'kg': 4}])
```

## Hidden checks

```python
expect("None ready", lambda: rows(get("queue")(sample, 12)), [])
expect("All ready", lambda: rows(get("queue")(sample.assign(ready=True), 9)), [{'id': 'B', 'kg': 10}])
```

## Solution

```python
import pandas as pd


def queue(frame, minimum):
    mask = frame["ready"] & (frame["kg"] >= minimum)
    return frame.loc[mask, ["id", "kg"]]
```

## Restored

The forklift operator sees just the qualifying shipments.
