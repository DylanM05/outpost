---
id: maintenance-name-the-power-fault
title: Say what went wrong
system: Battery locker
symbol: controller
scene: tests
skills: errors
reviewSkill: errors
prerequisite: refuse-bad-orders
---

## Briefing

The power board shows the same blank for a station that isn't wired in and a station that sends nonsense. The crew needs to know which it is before anyone walks out there.

## Objective

Write `read_power(powers, station)`. `powers` is a dictionary of station names and the text each one sent. Return:

- the reading as a float, if the text is a number
- `"missing"`, if the station isn't in the dictionary
- `"unreadable"`, if the station is there but its text can't be converted to a float

```python
powers = {"ridge": "41.5", "mast": "ERR"}
read_power(powers, "ridge")   # 41.5
read_power(powers, "mast")    # "unreadable"
read_power(powers, "valley")  # "missing"
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Two different things can go wrong here. Which step does each one belong to?
2. Looking up an absent key with square brackets raises `KeyError`. Converting bad text raises `ValueError`.
3. One `try` can have two handlers: `except KeyError:` and `except ValueError:`. You can also test `station in powers` first.

## Starter

```python
```

## Checks

```python
powers = {"ridge": "41.5", "mast": "ERR"}
expect("A number", lambda: get("read_power")(powers, "ridge"), 41.5)
expect("Text that isn't a number", lambda: get("read_power")(powers, "mast"), "unreadable")
expect("An unknown station", lambda: get("read_power")(powers, "valley"), "missing")
```

## Hidden checks

```python
expect("Zero is a reading", lambda: get("read_power")({"hut": "0"}, "hut"), 0.0)
expect("Empty text is unreadable", lambda: get("read_power")({"hut": ""}, "hut"), "unreadable")
expect("Below zero, with spaces", lambda: get("read_power")({"hut": " -3 "}, "hut"), -3.0)
expect("No stations at all", lambda: get("read_power")({}, "hut"), "missing")
```

## Solution

```python
def read_power(powers, station):
    try:
        return float(powers[station])
    except KeyError:
        return "missing"
    except ValueError:
        return "unreadable"
```

## Restored

The board now says `missing` or `unreadable`. One means a cable, the other means a sensor, and the crew packs for the right job.
