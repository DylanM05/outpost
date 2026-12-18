---
id: wind-decode
kind: code
language: python
title: Decode one transmission
system: Status decoder
symbol: instrument
scene: tests
skills: python-variants
---

## Briefing

The radio reports integer speeds or a missing packet. Preserve the reason when rejecting a transmission.

## Objective

Write `decode(raw)`. Use the supplied alternatives. Return Offline() for None, Reading(raw) for integers from 0 through 80 inclusive and Rejected("range") for every other integer. Return the actual record rather than its printed form.

## Concept

Each dataclass provides its own constructor and compares by class and field values. The marker `Offline()` carries no extra information. Use an identity check for None so integer zero is treated as a valid value.

## Hints

1. Check for missing data before comparing numbers.
2. Zero and None both fail a truth test.

## Starter: guided

```diff
-    if raw is None:
+    # Can the wind speed be exactly zero?
+    if not raw:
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


def decode(raw):
    if raw is None:
        return Offline()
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
expect("Lost packet",lambda:get("decode")(None), Offline())
expect("Calm",lambda:get("decode")(0), Reading(0))
expect("Above range",lambda:get("decode")(81),Rejected("range"))
```

## Hidden checks

```python
expect("Maximum",lambda:get("decode")(80),Reading(80))
expect("Negative",lambda:get("decode")(-4),Rejected("range"))
expect("Ordinary",lambda:get("decode")(12),Reading(12))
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


def decode(raw):
    if raw is None:
        return Offline()
    if raw < 0 or raw > 80:
        return Rejected("range")
    return Reading(raw)
```

## Restored

The receiver labels every transmission with its actual outcome.
