---
id: dispatch-counts
kind: predict
language: python
title: Read a crate count
system: Intake trays
symbol: equipment
scene: console
skills: data-intake, reading-code
---

## Briefing

Two outposts label counts as text. Work out why the desk keeps reporting too many crates.

## Objective

Compare joining the raw fields with adding the converted counts. Which fields survive the filter? Type each line exactly as it prints.

## Concept

The plus sign joins two strings. Convert each value with `int` before adding quantities. A list comprehension can apply the same conversion to every field that passes a condition. The string `"0"` is truthy because it contains a character.

## Hints

1. The first print joins the raw labels.
2. The condition skips the empty string. The last print adds integers.

## Program

```python
fields = ["2", "05", "", "0"]
print(fields[0] + fields[1])
counts = [int(x) for x in fields if x]
print(counts)
print(sum(counts))
```

## Output

```text
205
[2, 5, 0]
7
```

## Restored

The desk can distinguish a label from the amount inside a crate.
