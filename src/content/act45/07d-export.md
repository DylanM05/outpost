---
id: dispatch-export
kind: code
language: python
title: Print a portable summary
system: Freight accounts
symbol: instrument
scene: tests
skills: data-models
---

## Briefing

The depot chief imports the summary into a separate tool. A stray row index shifted every field over by one.

## Objective

Write `export(frame)`. Return CSV text containing only depot and kg, in that order. Include the header and a newline after every line. Represent missing weights with the literal text unknown. Preserve row order, integer values and standard CSV quoting. The kg column uses the nullable Int64 dtype.

## Concept

`frame.to_csv` returns a string when called without a path. Use `index=False` for a report without row labels. Choose the column order with `columns=...` and a missing value label with `na_rep=...`. Set `lineterminator="\n"` to keep the same line endings across operating systems.

## Setup

```text
python-pandas
```

## Hints

1. Let the CSV writer quote names containing commas.
2. The missing value marker should appear only when the scale has no reading.

## Starter: guided

```diff
-                        na_rep="unknown", lineterminator="\n")
+                        # What should the receiving tool see for a missing weight?
+                        na_rep="", lineterminator="\n")
```

## Starter: standard

```python
import pandas as pd


def export(frame):
    columns = ["depot","kg"]
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
book = pd.DataFrame({"kg":pd.array([0,None],dtype="Int64"),"depot":["Bay, A","N"],"extra":[1,2]})
expect("Quoted name", lambda: get("export")(book.iloc[:1]), 'depot,kg\n"Bay, A",0\n')
expect("Unweighed", lambda: get("export")(book.iloc[1:]), 'depot,kg\nN,unknown\n')
```

## Hidden checks

```python
expect("Header only", lambda: get("export")(book.iloc[:0]), 'depot,kg\n')
expect("Export twice", lambda: get("export")(book), 'depot,kg\n"Bay, A",0\nN,unknown\n')
```

## Solution

```python
import pandas as pd


def export(frame):
    return frame.to_csv(columns=["depot","kg"], index=False,
                        na_rep="unknown", lineterminator="\n")
```

## Restored

The summary imports cleanly into the receiving tool.
