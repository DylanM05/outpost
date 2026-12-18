---
id: dispatch-utc
kind: code
language: python
title: Set the dispatch date
system: Intake trays
symbol: equipment
scene: tests
skills: data-intake
---

## Briefing

The western dock reports local time with an offset. The central ledger files every arrival on its UTC calendar day.

## Objective

Write `dispatch_day(stamp)`. Accept an ISO timestamp with a numeric UTC offset and return its UTC date as YYYY-MM-DD. Both positive and negative offsets occur.

## Concept

`datetime.fromisoformat` reads the time and its offset into an aware datetime. Call `astimezone(timezone.utc)` to express the same instant in UTC. Only then extract the date with `.date()` and format it with `.isoformat()`. Replacing a timezone label directly would change the instant.

## Hints

1. Midnight in a time zone ahead of UTC falls on the previous UTC day.
2. Convert the full instant while the hour and offset are still available.

## Starter: guided

```diff
-    return local.astimezone(timezone.utc).date().isoformat()
+    # Whose calendar are we using?
+    return local.date().isoformat()
```

## Starter: standard

```python
from datetime import datetime, timezone


def dispatch_day(stamp):
    local = datetime.fromisoformat(stamp)
```

## Starter: challenge

```python
from datetime import datetime, timezone
```

## Checks

```python
from datetime import datetime, timezone
expect("Midday", lambda: get("dispatch_day")("2026-03-20T12:00:00+03:00"), '2026-03-20')
expect("Across New Year", lambda: get("dispatch_day")("2026-01-01T01:00:00+05:30"), '2025-12-31')
```

## Hidden checks

```python
expect("Leap day", lambda: get("dispatch_day")("2024-02-28T23:45:00-04:00"), '2024-02-29')
expect("At midnight", lambda: get("dispatch_day")("2025-07-02T01:00:00+01:00"), '2025-07-02')
```

## Solution

```python
from datetime import datetime, timezone


def dispatch_day(stamp):
    local = datetime.fromisoformat(stamp)
    return local.astimezone(timezone.utc).date().isoformat()
```

## Restored

Every dock now agrees on the date of a handoff.
