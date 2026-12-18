---
id: wind-monitor
kind: code
language: python
title: Start the gale watch
system: Gale watch
symbol: controller
scene: tests
skills: python-variants, python-wrappers, functional
assessment: true
---

## Briefing

The storm has reached the western towers. A single monitor must read each transmission once, keep faults in the stream and use the correct calibration for each tower.

## Objective

Complete `adjust(sample, convert)` and `monitor(limit)`. The supplied `decode` checks raw packets and `action` chooses the response.

1. For a Reading, adjust must return a new Reading containing the result of calling convert once on its speed. Return Offline and Rejected unchanged without calling convert.
2. Support `watch = monitor(limit)(convert)`. Each watch accepts any iterable of raw integer speeds or None and returns a lazy iterator of (Sample, action string) pairs in input order.
3. For each packet, decode first, then adjust and finally decide the action using the adjusted result. The raw 0 through 80 rule applies only before calibration. An adjusted speed can exceed 80.
4. Consume only the next requested packet. Allow multiple independent calibrations from one limit and repeated uses of a configured watch.

For example, with a limit of 10 and a conversion that doubles the reading, input `[5, None]` yields `(Reading(10), "halt")` followed by `(Offline(), "inspect")`.

## Concept

Treat the limit and the conversion as configuration. The input stream arrives later, so the two configuration calls should return functions. A function containing `yield` produces an iterator when called. Each `next` resumes execution until one result is ready. This is useful for streams with no known end. Keep any per-stream iteration state inside that final function.

## Hints

1. Write the single-sample transformation first. Check that a rejection keeps its reason and identity.
2. Return a function at each configuration step. Put the loop and yield in the innermost function.

## Starter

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


def adjust(sample, convert):
    pass


def monitor(limit):
    pass
```

## Checks

```python
Reading, Offline, Rejected = get("Reading"), get("Offline"), get("Rejected")
def run(raw, limit=10, convert=lambda x:x*2):
    return list(get("monitor")(limit)(convert)(raw))
expect("Calibrate before deciding",lambda:run([0,5]),[(Reading(0),"run"),(Reading(10),"halt")])
expect("Keep fault positions",lambda:run([None,-1,81]),[(Offline(),"inspect"),(Rejected("range"),"reject range"),(Rejected("range"),"reject range")])
expect("Empty input",lambda:run([]),[])
expect("Adjusted speed can exceed 80",lambda:run([80]),[(Reading(160),"halt")])
```

## Hidden checks

```python
def pull():
    history = []
    def packets():
        for x in [None,5,9]:
            history.append(x)
            yield x
    events = get("monitor")(6)(lambda x:x+1)(packets())
    before = list(history)
    return before, next(events), next(events), history
expect("Demand driven",pull,([],(Offline(),"inspect"),(Reading(6),"halt"),[None,5]))
seen = []
def log(value):
    seen.append(value)
    return value
expect("Mixed readings",lambda:run([None,81,0,3],2,log)[-1],(Reading(3),"halt"))
expect("Only valid speeds once",lambda:seen,[0,3])
def reuse():
    configure = get("monitor")(8)
    a,b = configure(lambda x:x), configure(lambda x:x+5)
    return [next(w(iter([4])))[1] for w in (a,b,a)]
expect("Independent stations",reuse,["run","halt","run"])
fault = Rejected("power")
check("Preserve the fault",lambda:get("adjust")(fault,lambda _:1/0) is fault)
expect("Direct calibration",lambda:get("adjust")(Reading(3),lambda x:x-2),Reading(1))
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


def adjust(sample, convert):
    match sample:
        case Reading(speed):
            return Reading(convert(speed))
        case Offline() | Rejected(_):
            return sample


def monitor(limit):
    def configure(convert):
        def watch(values):
            for raw in values:
                sample = adjust(decode(raw), convert)
                yield sample, action(sample, limit)
        return watch
    return configure
```

## Restored

The western towers now share a live monitor. Each tower keeps its own conversion, and every missing packet reaches the operator.
