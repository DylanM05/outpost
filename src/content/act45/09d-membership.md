---
id: dispatch-membership
kind: code
language: python
title: Match an approved route
system: Column engine
symbol: equipment
scene: tests
skills: data-polars
---

## Briefing

The approved directory contains duplicate rows. The night crew only needs to know whether each shipment has a match.

## Objective

Write `approved(loads, routes)`. Both inputs are Polars DataFrames with a depot field. Keep all columns from loads for rows whose depot appears in routes. Keep repeated loads without multiplying them. Return a Polars DataFrame sorted by unique ticket ascending. Routes may have extra fields.

## Concept

A semi join tests membership using a key and keeps the matching left rows. It does not bring in fields from the right. An anti join keeps the left rows that failed to match. These join modes are useful when a directory has many rows for a single key.

## Setup

```text
python-polars
```

## Hints

1. Call loads.join with on="depot" and choose a membership join.
2. Check whether the output should show approved or rejected tickets.

## Starter: guided

```diff
-    matches = loads.join(routes, on="depot", how="semi")
+    # Which half of the membership test should remain?
+    matches = loads.join(routes, on="depot", how="anti")
```

## Starter: standard

```python
import polars as pl


def approved(loads, routes):
    key = "depot"
```

## Starter: challenge

```python
import polars as pl
```

## Checks

```python
import polars as pl
book = pl.DataFrame({"ticket":[4,2,1],"depot":["M","A","M"]})
routes = pl.DataFrame({"depot":["M","M"],"line":[1,2]})
expect("Only load columns", lambda: get("approved")(book, routes).columns, ['ticket', 'depot'])
expect("No multiplication", lambda: get("approved")(book, routes).rows(), [(1, 'M'), (4, 'M')])
```

## Hidden checks

```python
expect("Empty directory", lambda: get("approved")(book,routes.head(0)).height, 0)
expect("Every route", lambda: get("approved")(book,book).rows(), [(1, 'M'), (2, 'A'), (4, 'M')])
```

## Solution

```python
import polars as pl


def approved(loads, routes):
    matches = loads.join(routes, on="depot", how="semi")
    return matches.sort("ticket")
```

## Restored

Every approved shipment appears once regardless of directory duplicates.
