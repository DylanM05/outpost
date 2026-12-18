---
id: dispatch-unpack
kind: code
language: python
title: Unpack the arrival slips
system: Intake trays
symbol: equipment
scene: tests
skills: data-intake
---

## Briefing

Scanners send a list of (depot code, quantity) pairs. An empty quantity means the scale was disconnected.

## Objective

Write `unpack(slips)`. Return a list of pairs in input order. Trim both strings and convert the quantity to an integer. Drop pairs whose quantity is blank after trimming. Preserve leading zeros in depot codes and keep zero counts. All nonblank quantities are integer text.

## Concept

Unpack the fields with `for code, count in slips`. The condition in a comprehension tests each pair before Python evaluates the output expression. Test for missing text before calling `int`. Turning an identifier into a number can permanently erase its leading zeros.

## Hints

1. Use strip() without arguments to remove surrounding whitespace.
2. A recorded zero is useful. Only skip an empty trimmed string.

## Starter: guided

```diff
-    return [(code.strip(), int(count)) for code, count in slips if count.strip()]
+    # Does a scale reading of zero count as missing?
+    return [(code.strip(), int(count)) for code, count in slips if count.strip() and int(count)]
```

## Starter: standard

```python
def unpack(slips):
    return list(slips)
```

## Starter: challenge

```python

```

## Checks

```python
expect("Trim and convert", lambda: get("unpack")([(" 001 ", " 12 "),("S"," ")]), [('001', 12)])
expect("Empty crate", lambda: get("unpack")([("A","0")]), [('A', 0)])
```

## Hidden checks

```python
expect("Repeats", lambda: get("unpack")([("04","02"),("04","3")]), [('04', 2), ('04', 3)])
expect("No arrivals", lambda: get("unpack")([]), [])
```

## Solution

```python
def unpack(slips):
    return [(code.strip(), int(count)) for code, count in slips if count.strip()]
```

## Restored

The clerk can count empty crates without inventing a measurement.
