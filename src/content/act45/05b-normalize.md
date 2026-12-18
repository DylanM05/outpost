---
id: dispatch-normalize
kind: code
language: python
title: Standardize depot labels
system: Correction desk
symbol: controller
scene: tests
skills: data-quality
---

## Briefing

Clerks use mixed case and extra spaces when recording a depot. Some slips have no depot at all.

## Objective

Write `labels(codes)`. Return a list of trimmed uppercase strings from the input Series. Replace missing and whitespace-only codes with UNKNOWN. Preserve internal spaces and repeated labels.

## Concept

The Pandas `.str` accessor applies string methods to every value and preserves missing entries. Chain `.str.strip()` and `.str.upper()`. Use `.replace("", pd.NA)` to mark an empty string as missing, then `.fillna` to supply a label.

## Setup

```text
python-pandas
```

## Hints

1. Convert to the nullable string dtype if every value could be missing.
2. Trim before deciding whether a code is empty.

## Starter: guided

```diff
-    return names.replace("", pd.NA).fillna("UNKNOWN").tolist()
+    # Is a whitespace-only code marked missing after trimming?
+    return names.fillna("UNKNOWN").tolist()
```

## Starter: standard

```python
import pandas as pd


def labels(codes):
    names = codes.astype("string")
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
expect("Mixed labels", lambda: get("labels")(pd.Series([" a ","North bay",None])), ['A', 'NORTH BAY', 'UNKNOWN'])
expect("Whitespace only", lambda: get("labels")(pd.Series(["   ",""])), ['UNKNOWN', 'UNKNOWN'])
```

## Hidden checks

```python
expect("All missing", lambda: get("labels")(pd.Series([None,None])), ['UNKNOWN', 'UNKNOWN'])
expect("Repeated", lambda: get("labels")(pd.Series(["x","X","0"])), ['X', 'X', '0'])
```

## Solution

```python
import pandas as pd


def labels(codes):
    names = codes.astype("string").str.strip().str.upper()
    return names.replace("", pd.NA).fillna("UNKNOWN").tolist()
```

## Restored

North Bay now has one recognizable label.
