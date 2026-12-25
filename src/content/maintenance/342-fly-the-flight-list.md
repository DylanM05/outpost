---
id: maintenance-fly-the-flight-list
title: Work through the flight list
system: Battery locker
symbol: controller
scene: tests
skills: errors
reviewSkill: errors
prerequisite: refuse-bad-orders
---

## Briefing

The drone refuses a flight when its battery is too low. One refusal shouldn't cancel the rest of the morning's list.

## Objective

Write `fly_all(drone, flights)`. `flights` is a list of minutes. Call `drone.fly(minutes)` once for each, in order. The drone raises `ValueError` when it refuses a flight. Return a tuple of two lists: the flights that were flown, then the ones refused, both in their original order.

Handle only `ValueError`. Any other error is a fault in the program and must reach the caller. For example, with a drone that has 30 minutes of battery:

```python
fly_all(drone, [20, 15, 10])  # ([20, 10], [15])
```

The checks supply the drone. You don't need to write its class.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Decide where the `try` goes. Should one refusal end the loop, or only that flight?
2. Put the `try` inside the loop, with only `drone.fly(minutes)` in it.
3. Use `except ValueError:` to add the flight to the refused list. Add it to the flown list only when `fly` didn't raise.

## Starter

```python
```

## Checks

```python
class TestDrone:
    def __init__(self, battery):
        self.battery = battery
        self.asked = []

    def fly(self, minutes):
        self.asked.append(minutes)
        if minutes > self.battery:
            raise ValueError("not enough battery")
        self.battery = self.battery - minutes


expect("Carry on after a refusal", lambda: get("fly_all")(TestDrone(30), [20, 15, 10]), ([20, 10], [15]))
expect("Nothing refused", lambda: get("fly_all")(TestDrone(30), [5, 5]), ([5, 5], []))
```

## Hidden checks

```python
class BrokenDrone:
    def fly(self, minutes):
        raise TypeError("wiring fault")


def reaches_caller():
    try:
        get("fly_all")(BrokenDrone(), [5])
    except TypeError:
        return True
    return False


def asked():
    drone = TestDrone(10)
    get("fly_all")(drone, [20, 4, 20])
    return drone.asked


expect("Everything refused", lambda: get("fly_all")(TestDrone(1), [2, 3]), ([], [2, 3]))
expect("No flights", lambda: get("fly_all")(TestDrone(30), []), ([], []))
expect("Ask for each flight once", asked, [20, 4, 20])
check("Other errors reach the caller", reaches_caller, "Catch ValueError only, not every error.")
```

## Solution

```python
def fly_all(drone, flights):
    flown = []
    refused = []
    for minutes in flights:
        try:
            drone.fly(minutes)
        except ValueError:
            refused.append(minutes)
        else:
            flown.append(minutes)
    return (flown, refused)
```

## Restored

The drone flies everything its battery allows. The refused flights are on a list for the afternoon, after a charge.
