---
id: dispatch-select
kind: code
language: python
title: Read a Polars manifest
system: Column engine
symbol: equipment
scene: tests
skills: data-polars
---

## Briefing

The night crew uses Polars. They want the same shipment totals that dispatch computed in Pandas.

## Objective

Write `manifest(records)`. Accept a nonempty list of dictionaries containing id, crates and kg_each. Return a Polars DataFrame with exactly two columns in order, id and kg. Multiply crates by kg_each to get kg. Preserve input order.

## Concept

Use `import polars as pl`. Construct a table with `pl.DataFrame(records)`. In Pandas, selecting a column on a specific table gives you its Series. In Polars, `pl.col("crates")` is an expression you can reuse. Pass expressions to `select` to produce a new table. Use `.alias("kg")` to name the result of an expression. Polars has no implicit row index.

## Setup

```text
python-polars
```

## Hints

1. Select the identifier first.
2. Multiply two column expressions before naming their result.

## Starter: guided

```diff
-    weight = pl.col("crates") * pl.col("kg_each")
+    # How many times should each weight be counted?
+    weight = pl.col("crates") + pl.col("kg_each")
```

## Starter: standard

```python
import polars as pl


def manifest(records):
    frame = pl.DataFrame(records)
```

## Starter: challenge

```python
import polars as pl
```

## Checks

```python
import polars as pl
records = [dict(id="Z",crates=3,kg_each=4), dict(id="A",crates=0,kg_each=8)]
expect("Output schema", lambda: get("manifest")(records).columns, ['id', 'kg'])
expect("One row per ticket", lambda: get("manifest")(records).rows(), [('Z', 12), ('A', 0)])
```

## Hidden checks

```python
expect("Single crate", lambda: get("manifest")(records[:1]).to_dicts(), [{'id': 'Z', 'kg': 12}])
expect("Different factors", lambda: get("manifest")([dict(id="X",crates=1,kg_each=9)]).rows(), [('X', 9)])
```

## Solution

```python
import polars as pl


def manifest(records):
    frame = pl.DataFrame(records)
    weight = pl.col("crates") * pl.col("kg_each")
    return frame.select(pl.col("id"), weight.alias("kg"))
```

## Restored

The night shift can compute a weight column from scanner records.
