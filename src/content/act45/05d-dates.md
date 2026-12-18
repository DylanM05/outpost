---
id: dispatch-dates
kind: code
language: python
title: Reject invalid service days
system: Correction desk
symbol: controller
scene: tests
skills: data-quality
---

## Briefing

The calendar feed includes impossible dates. A malformed row should not prevent the next valid dispatch.

## Objective

Write `valid(frame)`. Read the day column as YYYY-MM-DD dates. Remove rows with missing or impossible dates, preserve all other fields and row order, and add weekday with the full English weekday name. Keep the original day text. Return a Pandas DataFrame.

## Concept

`pd.to_datetime` with a format and `errors="coerce"` marks impossible dates as NaT, the datetime equivalent of a missing value. Use `.dt.day_name()` on the parsed Series. A boolean mask still lines up with the original rows because parsing preserves the index.

## Setup

```text
python-pandas
```

## Hints

1. Use the format string %Y-%m-%d.
2. Apply notna to the parsed dates. A nonempty string can still be an impossible date.

## Starter: guided

```diff
-    return frame.assign(weekday=dates.dt.day_name()).loc[dates.notna()]
+    # Does the original text know whether February has 30 days?
+    return frame.assign(weekday=dates.dt.day_name()).loc[frame["day"].notna()]
```

## Starter: standard

```python
import pandas as pd


def valid(frame):
    raw = frame["day"]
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
days = D({"day":["2024-02-29",None,"2024-02-30"],"kg":[4,1,2]},index=[6,4,2])
expect("Missing receipt", lambda: rows(get("valid")(days.iloc[:2])), [{'day': '2024-02-29', 'weekday': 'Thursday', 'kg': 4}])
expect("Impossible date", lambda: rows(get("valid")(days)), [{'day': '2024-02-29', 'weekday': 'Thursday', 'kg': 4}])
```

## Hidden checks

```python
expect("Year boundary", lambda: rows(get("valid")(D({"day":["2025-01-01","2024-12-31"]}))), [{'day': '2025-01-01', 'weekday': 'Wednesday'}, {'day': '2024-12-31', 'weekday': 'Tuesday'}])
expect("All invalid", lambda: rows(get("valid")(D({"day":["bad"]}))), [])
```

## Solution

```python
import pandas as pd


def valid(frame):
    dates = pd.to_datetime(frame["day"], format="%Y-%m-%d", errors="coerce")
    return frame.assign(weekday=dates.dt.day_name()).loc[dates.notna()]
```

## Restored

The dispatch calendar contains only dates that occurred.
