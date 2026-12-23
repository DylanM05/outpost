---
id: nothing-was-checked
kind: predict
title: Nothing was checked
system: Claim check
symbol: instrument
scene: console
skills: agent-verification, reading-code
---

## Briefing

The proving ground pulls ropes and anchors until they break. An agent wrote a script that looks for weak gear in the test logs, ran it and reported that every log passes. The anchors in one of those logs broke at half the load they should hold.

## Objective

Type what this program prints. For each call to `report`, work out which files end up in `chosen` before you follow the loop.

## Concept

A check can pass because everything was fine, or because it looked at nothing. The two look the same if you only read the last line.

`all([])` is `True`. No item in an empty list breaks the rule, so Python says the rule holds. A loop over an empty list does nothing and raises no error. A wrong folder or a filter that matches no files can leave a check with an empty list.

So when an agent says a check passed, ask how much it checked. "0 failed" means little until you know it was 0 out of 40. A good check prints the count, and fails when the count is zero.

## Hints

1. `endswith` cares about capitals. Does `"ropes.CSV"` end with `".csv"`?
2. In the first call `chosen` is empty, so the loop body never runs. The Lesson says what `all` gives for an empty list.
3. In the second call two files are chosen, so two `checking` lines come first. One of the files has 3 weak items.

## Program

```python
weak_items = {"ropes.CSV": 0, "anchors.CSV": 3, "notes.txt": 0}


def report(chosen):
    failed = 0
    for name in chosen:
        print("checking", name)
        if weak_items[name] > 0:
            failed += 1
    print(failed, "failed")
    print("all good:", all(weak_items[name] == 0 for name in chosen))


report([name for name in weak_items if name.endswith(".csv")])
print("again")
report([name for name in weak_items if name.lower().endswith(".csv")])
```

## Output

```text
0 failed
all good: True
again
checking ropes.CSV
checking anchors.CSV
1 failed
all good: False
```

## Restored

The anchors go in the scrap bin. The script now prints how many logs it read, and stops with an error when that number is zero.
