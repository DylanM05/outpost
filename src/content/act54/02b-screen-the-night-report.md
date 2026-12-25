---
id: screen-the-night-report
title: The night report
system: Interview table
symbol: controller
scene: tests
skills: interviewing, debugging
inspect: unstated
---

## Briefing

You're handed code you've never seen, and a message from the person who uses it:

> "When I open the report twice, the reading counts go up, though nothing new came in. And Lark's battery went completely flat last night, but the report says it's fine."

Find what causes each symptom before you change anything.

## Objective

Flag every line that breaks these rules, or choose **No faults** if they all hold.

- `report(readings)` returns one line per drone, such as `kite avg=12.0 readings=1`.
- A reading of `None` means the sensor failed. Leave it out. Every number is a real reading, including `0.0`.
- A drone with no usable readings doesn't appear.
- The lowest average comes first. Drones with equal averages are in alphabetical order.
- Each report covers only the readings it was given, however many reports came before it.

For the readings below, both printed lists should be `['lark avg=5.5 readings=2', 'kite avg=12.0 readings=1']`.

## Concept

A symptom tells you where the trouble shows. The cause can be several functions earlier.

Talk it through as you go: say what you expected, what you saw and the next thing you'll check. Follow one value from the input towards the wrong output, and stop at the first step that's already wrong. In a conversation, that running commentary lets the other person follow you and correct a wrong turn early.

One message can describe two separate faults. After you explain one symptom, check whether the other is still unexplained.

## Hints

1. Press **Run** and compare the two printed lists. What is different, given that the input is the same both times?
2. Follow Lark's `0.0` through `usable`. Then ask where `groups` comes from on the second call to `by_drone`.
3. Line 10 drops zero as well as `None`, so it needs `is not None`. On line 13, Python makes the default dictionary once, and every call shares it. Create a new dictionary inside the function.

## Starter

```python
READINGS = [
    {"drone": "kite", "volts": 12.0},
    {"drone": "lark", "volts": 11.0},
    {"drone": "kite", "volts": None},
    {"drone": "lark", "volts": 0.0},
]


def usable(readings):
    return [r for r in readings if r["volts"]]


def by_drone(readings, groups={}):
    for r in readings:
        groups.setdefault(r["drone"], []).append(r["volts"])
    return groups


def average(volts):
    return sum(volts) / len(volts)


def weakest_first(groups):
    return sorted(groups, key=lambda drone: (average(groups[drone]), drone))


def report(readings):
    groups = by_drone(usable(readings))
    return [f"{drone} avg={average(groups[drone]):.1f} readings={len(groups[drone])}"
            for drone in weakest_first(groups)]


print(report(READINGS))
print(report(READINGS))
```

## Faults

```text
10: A reading of 0.0 counts as false, so a flat battery is dropped along with the failed sensors. Only None should go.
13: The default dictionary is made once and shared by every call, so each report adds to the last one.
```

## Checks

```python
_night = [{"drone": "kite", "volts": 12.0}, {"drone": "lark", "volts": 11.0}, {"drone": "kite", "volts": None}, {"drone": "lark", "volts": 0.0}]
_right = ["lark avg=5.5 readings=2", "kite avg=12.0 readings=1"]
expect("A flat battery counts as a reading", lambda: get("report")(_night), _right)
expect("Opening the report again gives the same answer", lambda: (get("report")(_night), get("report")(_night))[1], _right)
```

## Hidden checks

```python
expect("A new batch shows only its own drones", lambda: get("report")([{"drone": "wren", "volts": 9.0}]), ["wren avg=9.0 readings=1"])
expect("Equal averages are in alphabetical order", lambda: get("report")([{"drone": "wren", "volts": 9.0}, {"drone": "hawk", "volts": 9.0}]),
       ["hawk avg=9.0 readings=1", "wren avg=9.0 readings=1"])
expect("A drone with only failed readings doesn't appear", lambda: get("report")([{"drone": "kite", "volts": None}]), [])
expect("No readings", lambda: get("report")([]), [])
```

## Solution

```python
READINGS = [
    {"drone": "kite", "volts": 12.0},
    {"drone": "lark", "volts": 11.0},
    {"drone": "kite", "volts": None},
    {"drone": "lark", "volts": 0.0},
]


def usable(readings):
    return [r for r in readings if r["volts"] is not None]


def by_drone(readings):
    groups = {}
    for r in readings:
        groups.setdefault(r["drone"], []).append(r["volts"])
    return groups


def average(volts):
    return sum(volts) / len(volts)


def weakest_first(groups):
    return sorted(groups, key=lambda drone: (average(groups[drone]), drone))


def report(readings):
    groups = by_drone(usable(readings))
    return [f"{drone} avg={average(groups[drone]):.1f} readings={len(groups[drone])}"
            for drone in weakest_first(groups)]


print(report(READINGS))
print(report(READINGS))
```

## Restored

Lark goes to the top of the charging list, and the report says the same thing however often it's opened. You traced two symptoms to two causes and left the rest of the code alone.
