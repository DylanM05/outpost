---
id: dispatch-parquet
kind: code
language: python
title: Retrieve a Parquet column
system: File reader
symbol: instrument
scene: tests
skills: data-intake
---

## Briefing

The warehouse stores wide shipment files. The load planner needs just one column from each file.

## Objective

Write `column(blob, name)`. Given bytes from a Parquet file and a valid column name, return the values of that column as a Python list in file order. Preserve missing values as None. Use PyArrow to read the requested column.

## Concept

Parquet groups values by column, so a reader can skip other fields. `pq.ParquetFile(io.BytesIO(blob))` opens a binary file in memory. Its `read(columns=["id"], use_threads=False)` method returns an Arrow table containing the selected column. Select a column by name on the table, then call `to_pylist()`. Use a single thread here because the lesson runs in a browser worker.

## Setup

```text
python-parquet
```

## Hints

1. Pass a list of column names to read.
2. A null in a column occupies a row. Removing it shifts all the later values.

## Starter: guided

```diff
-    return table[name].to_pylist()
+    # Will later rows still line up?
+    return table[name].drop_null().to_pylist()
```

## Starter: standard

```python
import io
import pyarrow.parquet as pq


def column(blob, name):
    file = pq.ParquetFile(io.BytesIO(blob))
```

## Starter: challenge

```python
import io
import pyarrow.parquet as pq
```

## Checks

```python
import io
import pyarrow.parquet as pq
import pyarrow as pa
def pack(values):
    buffer = io.BytesIO()
    pq.write_table(pa.table(values), buffer, compression=None)
    return buffer.getvalue()
blob = pack({"depot":["01","02","03"], "kg":[0,None,7], "open":[True,False,True]})
expect("Depot codes", lambda: get("column")(blob, "depot"), ['01', '02', '03'])
expect("Unknown load", lambda: get("column")(blob, "kg"), [0, None, 7])
```

## Hidden checks

```python
expect("Extra column", lambda: get("column")(blob,"open"), [True, False, True])
expect("No rows", lambda: get("column")(pack({"x": []}), "x"), [])
```

## Solution

```python
import io
import pyarrow.parquet as pq


def column(blob, name):
    file = pq.ParquetFile(io.BytesIO(blob))
    table = file.read(columns=[name], use_threads=False)
    return table[name].to_pylist()
```

## Restored

The planner can extract one measurement without unpacking every field.
