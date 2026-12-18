---
id: dispatch-inspect
kind: code
language: python
title: Inspect a new table
system: Dispatch register
symbol: controller
scene: tests
skills: data-frames
---

## Briefing

Extra fields keep appearing on the freight feed. Get a quick sample without dumping every record to the console.

## Objective

Write `profile(frame)`. Return a tuple of the row count, an ordered list of column names and the first two rows as a list of dictionaries. The input may have fewer than two rows and a custom index.

## Concept

`frame.shape` gives (rows, columns). `frame.columns.tolist()` reveals the labels in order. `frame.head(n)` takes the first n rows regardless of index labels. Use `.to_dict("records")` on the sample to omit the index. During exploration, `frame.info()` prints types and non-null counts.

## Setup

```text
python-pandas
```

## Hints

1. Use the full table to get the row count.
2. Ask head for the sample size even on a large table.

## Starter: guided

```diff
-    return frame.shape[0], frame.columns.tolist(), frame.head(2).to_dict("records")
+    # How many samples did the clerk request?
+    return frame.shape[0], frame.columns.tolist(), frame.head(1).to_dict("records")
```

## Starter: standard

```python
import pandas as pd


def profile(frame):
    rows, columns = frame.shape
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
expect("Short table", lambda: get("profile")(pd.DataFrame({"kg":[3],"run":["Q"]}, index=[42])), (1, ['kg', 'run'], [{'kg': 3, 'run': 'Q'}]))
expect("Stop at two", lambda: get("profile")(pd.DataFrame({"x":[3,2,1]},index=[9,5,0])), (3, ['x'], [{'x': 3}, {'x': 2}]))
```

## Hidden checks

```python
expect("No shipments", lambda: get("profile")(pd.DataFrame(columns=["kg"])), (0, ['kg'], []))
expect("All columns", lambda: get("profile")(pd.DataFrame({"z":[9,8],"a":[2,3]}))[1], ['z', 'a'])
```

## Solution

```python
import pandas as pd


def profile(frame):
    return frame.shape[0], frame.columns.tolist(), frame.head(2).to_dict("records")
```

## Restored

The operator can spot a changed header before importing a full shift.
