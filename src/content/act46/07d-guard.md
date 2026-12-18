---
id: wind-guard
kind: code
language: python
title: Route the alarm
system: Status decoder
symbol: instrument
scene: tests
skills: python-variants
---

## Briefing

The duty officer needs one explicit action for every possible sensor outcome. A high reading stops the rotor, while invalid data prompts an inspection or a fault report.

## Objective

Write `action(sample, limit)`. Return "halt" for a Reading at or above the integer limit, "run" for a lower Reading, "inspect" for Offline and "reject " followed by the reason for Rejected. Use the supplied Sample classes.

## Concept

A guard after a pattern adds a condition, as in `case Reading(x) if x < 0:`. If the guard is false, matching continues. Put the more specific guarded case before the general case for that class. Handle all alternatives so a fault never falls through to an implicit None.

## Hints

1. The guard can refer to the speed captured by the pattern.
2. At exactly the limit the rotor must stop.

## Starter: guided

```diff
-        case Reading(speed) if speed >= limit:
+        # Should the rotor turn at its limit?
+        case Reading(speed) if speed > limit:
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


def action(sample, limit):
    match sample:
        case Reading(speed):
            pass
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
expect("Below threshold", lambda: get("action")(Reading(4),5), 'run')
expect("At threshold", lambda: get("action")(Reading(5),5), 'halt')
expect("Signal lost", lambda: get("action")(Offline(),3), 'inspect')
```

## Hidden checks

```python
expect("Reason retained", lambda: get("action")(Rejected("power"),3), 'reject power')
expect("Unexpected gust", lambda: get("action")(Reading(50),8), 'halt')
expect("Calm at zero limit", lambda: get("action")(Reading(0),0), 'halt')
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


def action(sample, limit):
    match sample:
        case Reading(speed) if speed >= limit:
            return "halt"
        case Reading(_):
            return "run"
        case Offline():
            return "inspect"
        case Rejected(reason):
            return f"reject {reason}"
```

## Restored

Operators have a defined response to every status.
