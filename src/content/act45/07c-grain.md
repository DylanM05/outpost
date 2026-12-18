---
id: dispatch-grain
kind: code
language: python
title: Split facts from depot details
system: Freight accounts
symbol: instrument
scene: tests
skills: data-models
---

## Briefing

Dispatch repeats a large directory on every ticket. The analyst needs smaller tables without losing two identical measurements.

## Objective

Write `model(frame)`. The columns are ticket, depot, zone and kg. Ticket is unique. Each depot belongs to exactly one zone. Return a pair of DataFrames. The first holds ticket, depot and kg in input order. The second has a single depot, zone row per depot in order of first appearance. Use the specified column order.

## Concept

The grain of a table describes what one row represents. In the fact table each ticket is an observation. In the dimension table each depot has a single description. Keep the depot key in both so a many-to-one merge can reconstruct the original. Deduplicating facts on depot and kg could discard legitimate tickets.

## Setup

```text
python-pandas
```

## Hints

1. Project columns using a list of names inside brackets.
2. Only the dimension rows need deduplication.

## Starter: guided

```diff
-    depots = frame[["depot","zone"]].drop_duplicates()
+    # How many rows should describe each depot?
+    depots = frame[["depot","zone"]]
```

## Starter: standard

```python
import pandas as pd


def model(frame):
    facts = frame[["ticket","depot","kg"]]
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
book = pd.DataFrame({"ticket":[10,12,14],"zone":["East","West","East"],"depot":["B","A","B"],"kg":[4,0,4]})
expect("All tickets", lambda: get("model")(book)[0].values.tolist(), [[10, 'B', 4], [12, 'A', 0], [14, 'B', 4]])
expect("One description per depot", lambda: get("model")(book)[1].values.tolist(), [['B', 'East'], ['A', 'West']])
```

## Hidden checks

```python
expect("Project in order", lambda: [x.columns.tolist() for x in get("model")(book.iloc[:0])], [['ticket', 'depot', 'kg'], ['depot', 'zone']])
expect("Same zone across depots", lambda: get("model")(book.assign(zone="N"))[1].values.tolist(), [['B', 'N'], ['A', 'N']])
```

## Solution

```python
import pandas as pd


def model(frame):
    facts = frame[["ticket","depot","kg"]]
    depots = frame[["depot","zone"]].drop_duplicates()
    return facts, depots
```

## Restored

The smaller tables preserve every observation and the key needed to rebuild the full manifest.
