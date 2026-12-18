---
id: dispatch-csv
kind: code
language: python
title: Read the quoted manifest
system: File reader
symbol: instrument
scene: tests
skills: data-intake
---

## Briefing

One destination contains a comma and another spans two lines. Splitting the manifest at every comma broke both addresses.

## Objective

Write `addresses(text)`. Read CSV text with a header containing id and address in either order. Return a list of (id, address) string pairs in row order. Preserve whitespace, quotes and newlines within fields. Ignore any extra columns.

## Concept

`io.StringIO(text, newline="")` turns text into an in-memory file with line endings preserved. `csv.DictReader` consumes the first row as field names and yields one dictionary per record. It understands quoted commas and doubled quote marks. Pass it the whole stream so it can read a record across multiple lines.

## Hints

1. Index the dictionary by the names from the header.
2. A line break inside quotes belongs to the address.

## Starter: guided

```diff
-    return [(row["id"], row["address"]) for row in rows]
+    # Should a quoted space disappear?
+    return [(row["id"], row["address"].strip()) for row in rows]
```

## Starter: standard

```python
import csv
import io


def addresses(text):
    stream = io.StringIO(text, newline="")
```

## Starter: challenge

```python
import csv
import io
```

## Checks

```python
import csv
import io
expect("Quoted comma", lambda: get("addresses")("id,address\n01,\"Pier, East\"\n"), [('01', 'Pier, East')])
expect("Preserve spaces", lambda: get("addresses")("address,id\n\" Pier 2 \",X\n"), [('X', ' Pier 2 ')])
```

## Hidden checks

```python
expect("Multiline", lambda: get("addresses")('id,address,n\nA,"Deck\n""Q""",1\n'), [('A', 'Deck\n"Q"')])
expect("Header only", lambda: get("addresses")("id,address\n"), [])
```

## Solution

```python
import csv
import io


def addresses(text):
    rows = csv.DictReader(io.StringIO(text, newline=""))
    return [(row["id"], row["address"]) for row in rows]
```

## Restored

Dispatch can read an entire address from one record.
