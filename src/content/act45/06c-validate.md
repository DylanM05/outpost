---
id: dispatch-validate
kind: code
language: python
title: Prevent double billing
system: Manifest ledger
symbol: equipment
scene: tests
skills: data-quality
---

## Briefing

A duplicate rate in the directory multiplied every bill on its route. Reject ambiguous directories before calculating the total.

## Objective

Write `invoice(loads, rates)`. Join loads (depot, kg) with rates (depot, fee) and return total kg times fee across all loads as a Python integer. Every load has a rate. A depot may ship many loads. Raise ValueError if any depot appears twice in rates, including unused depots. Values are integers.

## Concept

`merge` can check how many times a key occurs on each side. `validate="many_to_one"` requires the right keys to be unique. A violation raises Pandas MergeError, a subclass of ValueError. A many-to-many join permits multiplication of matching rows. Summing afterward can hide the mistake.

## Setup

```text
python-pandas
```

## Hints

1. Multiple shipments are normal on the left. Validate the directory on the right.
2. Choose the relationship that requires a unique rate per depot.

## Starter: guided

```diff
-    priced = loads.merge(rates, on="depot", validate="many_to_one")
+    # Should one shipment match multiple rates?
+    priced = loads.merge(rates, on="depot", validate="many_to_many")
```

## Starter: standard

```python
import pandas as pd


def invoice(loads, rates):
    key = "depot"
```

## Starter: challenge

```python
import pandas as pd
```

## Checks

```python
import pandas as pd
loads = pd.DataFrame({"depot":["A","A","B"], "kg":[3,5,4]})
rates = pd.DataFrame({"depot":["A","B"], "fee":[2,3]})
def rejected(table):
    try:
        get("invoice")(loads, table)
    except ValueError:
        return True
    return False
expect("Three shipments", lambda: get("invoice")(loads, rates), 28)
expect("Duplicate rate rejected", lambda: rejected(pd.concat([rates,rates.iloc[:1]])), True)
```

## Hidden checks

```python
unused = pd.DataFrame({"depot":["C","C"],"fee":[1,2]})
expect("Ambiguous unused depot", lambda: rejected(pd.concat([rates,unused])), True)
expect("No shipments", lambda: get("invoice")(loads.iloc[:0],rates), 0)
```

## Solution

```python
import pandas as pd


def invoice(loads, rates):
    priced = loads.merge(rates, on="depot", validate="many_to_one")
    return int((priced["kg"] * priced["fee"]).sum())
```

## Restored

The register stops a duplicate rate before any charge is posted.
