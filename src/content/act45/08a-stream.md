---
id: dispatch-stream
kind: code
language: python
title: Read the event stream
system: Return traffic
symbol: controller
scene: tests
skills: data-events
---

## Briefing

Each scan arrives on its own line as JSON. Late transmissions arrive out of order, and blank lines mark shift changes.

## Objective

Write `events(text)`. Each nonblank line is a JSON object with user, action and integer minute. Return a DataFrame with those columns in that order, sorted by minute ascending with ties in arrival order. Keep repeated events. Empty input must have all three columns.

## Concept

A JSON Lines file contains many separate JSON documents. Use `text.splitlines()`, skip blank lines and parse the rest individually. `pd.DataFrame.from_records(records, columns=names)` preserves the schema even with no events. A stable sort preserves arrival order on ties.

## Setup

```text
python-pandas
```

## Hints

1. Use line.strip() to detect an empty line.
2. Put the earliest minute first.

## Starter: guided

```diff
-    return frame.sort_values("minute", kind="stable", ascending=True)
+    # Should the most recent scan come first?
+    return frame.sort_values("minute", kind="stable", ascending=False)
```

## Starter: standard

```python
import json
import pandas as pd


def events(text):
    names = ["user", "action", "minute"]
```

## Starter: challenge

```python
import json
import pandas as pd
```

## Checks

```python
import json
import pandas as pd
stream = "".join(json.dumps(dict(user=u,action=a,minute=m))+"\n\n" for u,a,m in [("A","load",4),("B","load",1),("Z","scan",4)])
expect("Empty schema", lambda: get("events")(" \n").columns.tolist(), ['user', 'action', 'minute'])
expect("Late arrival", lambda: get("events")(stream)["user"].tolist(), ['B', 'A', 'Z'])
```

## Hidden checks

```python
expect("Equal minutes", lambda: get("events")(stream).values.tolist(), [['B', 'load', 1], ['A', 'load', 4], ['Z', 'scan', 4]])
expect("Retain repeats", lambda: get("events")(stream+stream).shape, (6, 3))
```

## Solution

```python
import json
import pandas as pd


def events(text):
    records = [json.loads(line) for line in text.splitlines() if line.strip()]
    frame = pd.DataFrame.from_records(records, columns=["user","action","minute"])
    return frame.sort_values("minute", kind="stable", ascending=True)
```

## Restored

The desk can replay scans in time order.
