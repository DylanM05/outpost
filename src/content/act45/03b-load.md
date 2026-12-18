---
id: dispatch-load
kind: code
language: python
title: Load the freight table
system: Dispatch register
symbol: controller
scene: tests
skills: data-frames
---

## Briefing

The dock called NA keeps vanishing from the incoming table. Another dock lost the first two zeros of its code.

## Objective

Write `load(text)`. Read CSV text with columns depot and kg into a Pandas DataFrame. Preserve all depot codes as text, including NA and leading zeros. Let Pandas infer integer weights. Column order follows the header. There are no missing weights.

## Concept

A DataFrame is a table of named columns sharing one row index. `pd.read_csv` accepts an open text stream such as `io.StringIO(text)`. Its dtype mapping chooses a type for selected columns, for example `dtype={"tag": str}`. Pandas also recognizes some text as missing during import. Set `keep_default_na=False` if those labels should remain literal.

## Setup

```text
python-pandas
```

## Hints

1. Ask for text only in the depot column.
2. An NA code should still be a string after reading.

## Starter: guided

```diff
-    return pd.read_csv(io.StringIO(text), dtype={"depot": str}, keep_default_na=False)
+    # Is NA a missing value or a dock?
+    return pd.read_csv(io.StringIO(text), dtype={"depot": str}, keep_default_na=True)
```

## Starter: standard

```python
import io
import pandas as pd


def load(text):
    source = io.StringIO(text)
```

## Starter: challenge

```python
import io
import pandas as pd
```

## Checks

```python
import io
import pandas as pd
expect("Text key and numeric value", lambda: get("load")("depot,kg\n007,12\n").to_dict("records"), [{'depot': '007', 'kg': 12}])
expect("North Annex", lambda: str(get("load")("depot,kg\nNA,3\n")["depot"].iloc[0]), 'NA')
```

## Hidden checks

```python
expect("Header order", lambda: get("load")("kg,depot\n0,018\n").columns.tolist(), ['kg', 'depot'])
expect("Integer weights", lambda: pd.api.types.is_integer_dtype(get("load")("kg,depot\n0,018\n")["kg"]), True)
expect("Header only", lambda: get("load")("kg,depot\n").shape, (0, 2))
```

## Solution

```python
import io
import pandas as pd


def load(text):
    return pd.read_csv(io.StringIO(text), dtype={"depot": str}, keep_default_na=False)
```

## Restored

North Annex reappears on the manifest.
