---
id: inspect-the-charger
title: Inspect the charger
system: Battery bank
symbol: equipment
scene: tests
skills: functions, debugging, reading-code
inspect: stated
---

## Briefing

A crew member changed the charger program. Now a partly filled cell shows a negative charge needed. There is exactly one fault in the change.

## Objective

`charge_needed(level, capacity)` should return how much more charge a cell needs. A cell at 30 out of 100 needs 70 more. A full cell needs 0.

## Concept

**Inspect.** Someone else wrote this program. The code stays read-only until you find the fault. Press **Run** to see what it prints. Compare that number with the answer you expected.

Click the number beside the line you think is wrong. That marks it with a **flag**. Click again to take the flag off. Press **Submit verdict** to check your choice.

**Repair.** Once you find the fault, the editor opens. Fix just that line. Press **Run** to try the examples, then **Submit** to check your repair.

## Hints

1. Follow the call at the bottom. Which number goes into `level`? Which goes into `capacity`?
2. The answer is the capacity minus the current level.
3. Line 2: `capacity - level`.

## Starter

```python
def charge_needed(level, capacity):
    missing = level - capacity
    return missing


print(charge_needed(30, 100))
```

## Faults

```text
2: It subtracts the wrong way round. A cell at 30 of 100 needs 70 more, not -70.
```

## Checks

```python
expect("30 of 100", lambda: get("charge_needed")(30, 100), 70)
expect("0 of 50", lambda: get("charge_needed")(0, 50), 50)
```

## Hidden checks

```python
expect("full cell", lambda: get("charge_needed")(100, 100), 0)
```

## Solution

```python
def charge_needed(level, capacity):
    missing = capacity - level
    return missing


print(charge_needed(30, 100))
```

## Restored

The charger requests 70 units for the partly filled cell and skips the full ones.
