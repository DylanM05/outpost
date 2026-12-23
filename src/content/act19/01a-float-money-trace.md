---
id: float-money-trace
kind: predict
title: Why financial systems avoid binary floats
system: Mint bench
symbol: instrument
scene: console
skills: financial-ledgers, reading-code
---

## Briefing

Binary floating-point numbers cannot represent `0.1` or `0.2` exactly — summing ten dimes in `float` drifts off by a tiny fraction and breaks exact equality checks! Ledgers use an exact representation instead, often integer **minor units** such as cents.

## Objective

Trace the float vs. integer-cent comparison below and predict **every line it prints**.

## Concept

A decimal fraction such as 0.1 has a repeating binary expansion. Storing it in a float rounds it to a nearby representable number. Each addition can round again. Integer cents represent whole cents exactly.

Python’s `decimal.Decimal` and SQL’s `NUMERIC` type are other common exact choices. Build a `Decimal` from text, as in `Decimal("0.10")`. `Decimal(0.10)` copies the float’s error. Some currencies have no minor unit and others have three decimal places, so keep the currency beside the amount.

## Hints

1. Compare the stored values before considering how they look when printed. Ten successive additions can round differently from one multiplication.
2. The `:02d` format prints the cents remainder as two digits, adding a leading zero when needed.

## Program

```python
print(0.1 + 0.2 == 0.3)
total = 0.0
for _ in range(10):
    total += 0.1
print(total == 1.0)
cents = 10 + 20 + 75
print(cents == 105)
print(f"${cents // 100}.{cents % 100:02d}")
```

## Output

```text
False
False
True
$1.05
```

## Restored

You can explain why payment ledgers avoid binary floats and store exact amounts.
