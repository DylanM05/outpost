---
id: dispatch-json
kind: code
language: python
title: Open nested delivery notes
system: File reader
symbol: instrument
scene: tests
skills: data-intake
---

## Briefing

The courier sends one JSON document per day. Every stop can contain several separate parcels.

## Objective

Write `parcels(text)`. Parse the JSON object and return a list of dictionaries with keys depot and kg, one per parcel, in stop then parcel order. For example, `{"stops":[{"depot":"H","parcels":[{"kg":2}]}]}` produces `[{"depot":"H","kg":2}]`. A missing parcels list means no parcels.

## Concept

`json.loads` converts JSON arrays into lists and objects into dictionaries. Each output row needs a field from its parent stop and a field from its own parcel. Nested loops make that relationship visible. `record.get("items", [])` supplies an empty list when a key is missing.

## Hints

1. Iterate over the stops in the decoded document.
2. Read the depot from the outer loop. Keep multiple parcels even when they weigh the same.

## Starter: guided

```diff
-        for parcel in stop.get("parcels", []):
+        # Can the courier leave more than one parcel?
+        for parcel in stop.get("parcels", [])[:1]:
```

## Starter: standard

```python
import json


def parcels(text):
    document = json.loads(text)
    rows = []
    return rows
```

## Starter: challenge

```python
import json
```

## Checks

```python
import json
expect("Single stop", lambda: get("parcels")('{"stops":[{"depot":"H","parcels":[{"kg":2}]}]}'), [{'depot': 'H', 'kg': 2}])
expect("Two parcels", lambda: get("parcels")('{"stops":[{"depot":"A","parcels":[{"kg":1},{"kg":0}]}]}'), [{'depot': 'A', 'kg': 1}, {'depot': 'A', 'kg': 0}])
```

## Hidden checks

```python
expect("Skip empty stops", lambda: get("parcels")('{"stops":[{"depot":"X"},{"depot":"B","parcels":[{"kg":1.5}]}]}'), [{'depot': 'B', 'kg': 1.5}])
expect("No stops", lambda: get("parcels")('{"stops":[]}'), [])
```

## Solution

```python
import json


def parcels(text):
    document = json.loads(text)
    rows = []
    for stop in document["stops"]:
        for parcel in stop.get("parcels", []):
            rows.append({"depot": stop["depot"], "kg": parcel["kg"]})
    return rows
```

## Restored

Each parcel has its own row and retains the depot code.
