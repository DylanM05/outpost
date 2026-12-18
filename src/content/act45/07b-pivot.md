---
id: dispatch-pivot
kind: code
language: python
title: Compare both shifts
system: Freight accounts
symbol: instrument
scene: tests
skills: data-models
---

## Briefing

The crew chief wants a side-by-side comparison of day and night weight. Each shift can submit several tickets.

## Objective

Write `shift_grid(frame)`. Input rows contain depot, shift (day or night) and integer kg. Return one row per depot sorted ascending with depot, day and night columns. Sum weights for repeated pairs. Missing combinations are zero, even if an entire shift is absent. Return a Pandas DataFrame.

## Concept

`pivot_table` places one field on the row axis and another on the column axis. Choose `aggfunc="sum"` to combine multiple tickets at the same coordinates and `fill_value=0` for gaps. Use `.reindex(columns=names, fill_value=0)` to include absent columns, then `reset_index()` to turn the depot index into a column.

## Setup

```text
python-pandas
```

## Hints

1. Use depot as index, shift as columns and kg as values.
2. A mean loses the total when two tickets share a shift.

## Starter: guided

```diff
-                             aggfunc="sum", fill_value=0)
+                             # Which aggregation keeps all kilograms?
+                             aggfunc="mean", fill_value=0)
```

## Starter: standard

```python
import pandas as pd


def shift_grid(frame):
    shifts = ["day", "night"]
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
book = D({"depot":["B","A","B"],"shift":["night","day","night"],"kg":[2,5,4]})
expect("Opposite shifts", lambda: rows(get("shift_grid")(book.iloc[:2])), [{'depot': 'A', 'day': 5, 'night': 0}, {'depot': 'B', 'day': 0, 'night': 2}])
expect("Repeated pair", lambda: rows(get("shift_grid")(book)), [{'depot': 'A', 'day': 5, 'night': 0}, {'depot': 'B', 'day': 0, 'night': 6}])
```

## Hidden checks

```python
expect("No day crew", lambda: rows(get("shift_grid")(book.iloc[[0,2]])), [{'depot': 'B', 'day': 0, 'night': 6}])
expect("No night crew", lambda: rows(get("shift_grid")(book.iloc[[1]])), [{'depot': 'A', 'day': 5, 'night': 0}])
```

## Solution

```python
import pandas as pd


def shift_grid(frame):
    grid = frame.pivot_table(index="depot", columns="shift", values="kg",
                             aggfunc="sum", fill_value=0)
    return grid.reindex(columns=["day","night"], fill_value=0).reset_index()
```

## Restored

Day and night crews can compare totals on the same row.
