---
id: dispatch-index
kind: code
language: python
title: Find a ticket by label
system: Dispatch register
symbol: controller
scene: tests
skills: data-frames
---

## Briefing

Ticket numbers happen to be integers. The sort order changed overnight, so a ticket number no longer tells you where its row sits.

## Objective

Write `ticket(frame, number)`. The input has distinct ticket numbers in its index and a kg column. Return a pair of Python integers containing the weight for the requested ticket, then the weight in the first physical row. The ticket exists.

## Concept

`frame.loc[label, "kg"]` selects by index label. `frame["kg"].iloc[position]` counts from zero in the current order. These methods agree only when the labels match their positions. Convert the selected scalars with `int` for the dispatch API.

## Setup

```text
python-pandas
```

## Hints

1. Use the ticket number only in the label lookup.
2. Try labels [1, 0]. Which value occupies position zero?

## Starter: guided

```diff
-    return int(frame.loc[number, "kg"]), int(frame["kg"].iloc[0])
+    # Does the ticket identify a label or a position?
+    return int(frame["kg"].iloc[number]), int(frame["kg"].iloc[0])
```

## Starter: standard

```python
import pandas as pd


def ticket(frame, number):
    weights = frame["kg"]
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
expect("Original order", lambda: get("ticket")(pd.DataFrame({"kg":[12,8]}), 1), (8, 12))
expect("After sorting", lambda: get("ticket")(pd.DataFrame({"kg":[12,8]}, index=[1,0]),0), (8, 12))
```

## Hidden checks

```python
expect("Sparse labels", lambda: get("ticket")(pd.DataFrame({"kg":[0,6]}, index=[87,21]),87), (0, 0))
expect("Negative ticket", lambda: get("ticket")(pd.DataFrame({"kg":[8,3]}, index=[-1,10]),-1), (8, 8))
```

## Solution

```python
import pandas as pd


def ticket(frame, number):
    return int(frame.loc[number, "kg"]), int(frame["kg"].iloc[0])
```

## Restored

Operators can retrieve the correct parcel from a sorted register.
