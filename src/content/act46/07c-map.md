---
id: wind-map
kind: code
language: python
title: Calibrate successful samples
system: Status decoder
symbol: instrument
scene: tests
skills: python-variants
---

## Briefing

The calibration library only accepts numbers. Calling it on a disconnected sensor would turn a known fault into an exception.

## Objective

Write `adjust(sample, convert)`. Accept any Sample. For a Reading, call convert once on the speed and wrap the number it returns in a new Reading. Forward both other variants as the exact original object without calling convert. Leave inputs untouched.

## Concept

Pattern matching can dispatch work to the case that has the required field. `case Offline() | Rejected(_):` groups alternatives with the same action. The underscore ignores a field without discarding it from the original object. Mapping a successful result lets a chain of conversions pass failures through unchanged.

## Hints

1. The conversion receives a number. The caller expects a Sample back.
2. The new Reading should store the result of the conversion.

## Starter: guided

```diff
-            return Reading(convert(speed))
+            # Was the calibration function used?
+            return Reading(speed)
```

## Starter: standard

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class Reading:
    speed: int


@dataclass(frozen=True)
class Offline:
    pass


@dataclass(frozen=True)
class Rejected:
    reason: str


Sample = Reading | Offline | Rejected


def adjust(sample, convert):
    match sample:
        case Reading(speed):
            pass
        case _:
            return sample
```

## Starter: challenge

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class Reading:
    speed: int


@dataclass(frozen=True)
class Offline:
    pass


@dataclass(frozen=True)
class Rejected:
    reason: str


Sample = Reading | Offline | Rejected
```

## Checks

```python
Reading, Offline, Rejected = get("Reading"), get("Offline"), get("Rejected")
lost = Offline()
expect("Scale wind",lambda:get("adjust")(Reading(5),lambda x:x*3),Reading(15))
check("Keep offline",lambda:get("adjust")(lost,lambda x:1/0) is lost)
```

## Hidden checks

```python
bad = Rejected("clock")
check("Preserve reason",lambda:get("adjust")(bad,lambda x:1/0) is bad)
seen = []
def change(x):
    seen.append(x)
    return x+1
expect("Zero still converts",lambda:get("adjust")(Reading(0),change),Reading(1))
expect("One conversion",lambda:seen,[0])
```

## Solution

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class Reading:
    speed: int


@dataclass(frozen=True)
class Offline:
    pass


@dataclass(frozen=True)
class Rejected:
    reason: str


Sample = Reading | Offline | Rejected


def adjust(sample, convert):
    match sample:
        case Reading(speed):
            return Reading(convert(speed))
        case Offline() | Rejected(_):
            return sample
```

## Restored

The converter can work with a batch containing failed transmissions.
