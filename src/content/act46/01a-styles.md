---
id: wind-styles
kind: predict
language: python
title: Trace two wind reports
system: Anemometer rack
symbol: instrument
scene: console
skills: functional, reading-code
---

## Briefing

An older controller keeps a running log on an object. Its replacement computes a report from a single batch. Determine what each console will display after two batches.

## Objective

Keep the meter’s running total beside the result for each individual batch. Type each line exactly as it prints.

## Concept

An object can own state that persists between calls. An imperative loop tells the controller how to update that state. A declarative expression like `sum(x for x in data if x > 0)` describes the result you want. Python supports both approaches inside functions and methods. Look at the lifetime of each piece of data before deciding whether two reports mean the same thing.

## Hints

1. Each call to record changes the same instance.
2. The report sees only the batch passed to it.

## Program

```python
class Meter:
    def __init__(self):
        self.total = 0

    def record(self, batch):
        for gust in batch:
            if gust > 0:
                self.total += gust
        return self.total


def report(batch):
    return sum(x for x in batch if x > 0)


meter = Meter()
for batch in ([3, -1, 5], [0, 2]):
    print(meter.record(batch), report(batch))
```

## Output

```text
8 8
10 2
```

## Restored

The operator can tell a running total from a single-batch report.
