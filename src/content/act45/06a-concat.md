---
id: dispatch-concat
kind: code
language: python
title: Stack shift records
system: Manifest ledger
symbol: equipment
scene: tests
skills: data-quality
---

## Briefing

Both dispatch shifts start numbering their rows at zero. The combined table needs a fresh index and a way to trace each row back to its shift.

## Objective

Write `stack(day, night)`. Given two DataFrames with identical columns, append a shift column with day or night, stack day rows above night rows and return a DataFrame with a fresh zero-based increasing index. Preserve repeated shipments and leave the inputs unchanged.

## Concept

`pd.concat([first, second], ignore_index=True)` stacks rows vertically and creates consecutive row labels. `.assign(shift="day")` adds a constant column on a new table. Give each source a label before stacking so its origin survives the new index.

## Setup

```text
python-pandas
```

## Hints

1. Tag the two inputs separately.
2. The original row numbers need not survive.

## Starter: guided

```diff
-    return pd.concat(frames, ignore_index=True)
+    # Are the row labels unique after stacking?
+    return pd.concat(frames, ignore_index=False)
```

## Starter: standard

```python
import pandas as pd


def stack(day, night):
    frames = [day, night]
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
a, b = pd.DataFrame({"id":["M"]},index=[15]), pd.DataFrame({"id":["M"]})
expect("Shift tags", lambda: get("stack")(a,b).to_dict("records"), [{'id': 'M', 'shift': 'day'}, {'id': 'M', 'shift': 'night'}])
expect("Fresh labels", lambda: get("stack")(a,b).index.tolist(), [0, 1])
```

## Hidden checks

```python
expect("Night only", lambda: get("stack")(a.iloc[:0],b).to_dict("records"), [{'id': 'M', 'shift': 'night'}])
expect("Keep sources", lambda: (a.columns.tolist(),b.columns.tolist()), (['id'], ['id']))
```

## Solution

```python
import pandas as pd


def stack(day, night):
    frames = [day.assign(shift="day"), night.assign(shift="night")]
    return pd.concat(frames, ignore_index=True)
```

## Restored

Every row can be traced to its original shift.
