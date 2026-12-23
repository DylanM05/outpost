---
id: wind-alternatives
kind: predict
language: python
title: Recognize sensor outcomes
system: Status decoder
symbol: instrument
scene: console
skills: python-variants, reading-code
---

## Briefing

An earlier controller reported zero whenever a tower went offline. Dispatch cannot tell a calm day from a failed radio. Read the replacement display.

## Objective

Match each sample to a case. How does the display handle a measured speed of zero? Type each line exactly as it prints.

## Concept

A sum type describes alternatives. A sample is a Reading with a speed, an Offline marker or a Rejected record with a reason. A union annotation documents these choices. Python does not enforce it at runtime. The `match` statement checks cases in order. A class pattern such as `Reading(speed)` binds a field so its value is available inside that case. `@dataclass` above a class writes the constructor for the listed fields, and makes two objects equal when their class and fields match. `frozen=True` prevents accidental field reassignment.

## Hints

1. The parentheses on Offline() check the class of the sample.
2. The Reading case still matches a speed of zero.

## Program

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


def show(sample: Sample):
    match sample:
        case Reading(speed):
            return f"{speed} m/s"
        case Offline():
            return "no signal"
        case Rejected(reason):
            return f"check {reason}"


for value in (Reading(0), Offline(), Rejected("range")):
    print(show(value))
```

## Output

```text
0 m/s
no signal
check range
```

## Restored

Radio failures no longer resemble calm weather.
