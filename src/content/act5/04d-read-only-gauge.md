---
id: read-only-gauge
title: A gauge, not a button
system: Battery locker
symbol: controller
scene: tests
skills: encapsulation, classes
---

## Briefing

The planners keep forgetting the parentheses. They write `mule.battery_left` and get `<bound method Drone.battery_left of ...>` on the flight board where a number should be. A battery level is something you read, like a gauge. Reading it shouldn't look like pressing a button, and nobody should be able to push the needle.

## Objective

Give `Drone` two values that are read without parentheses and can't be set from outside:

- `battery`: the minutes left.
- `battery_percent`: the battery as a percentage of `MAX_BATTERY`. For 45 minutes of 90, that's `50.0`.

Both must always match the drone's battery now, even after a flight or a charge. Assigning to either one raises an `AttributeError`.

```python
mule = Drone("Mule", 30, 45)
mule.battery          # 45
mule.battery_percent  # 50.0
mule.battery = 500    # AttributeError
```

Keep `battery_left()` working too, because older programs still call it.

## Concept

A **property** is a method you read like an attribute. Put `@property` on the line above the method:

```python
class Crate:
    MAX_WEIGHT = 25

    def __init__(self, label):
        self.label = label
        self._weight = 0

    @property
    def weight(self):
        return self._weight

    @property
    def space_left(self):
        return Crate.MAX_WEIGHT - self._weight
```

Now `crate.weight` runs the method and gives you its result, with no parentheses. With them, `crate.weight()` fails, because it tries to call the number.

A line that starts with `@` above a function is a **decorator**. It changes how the function below it works. You'll meet more of them. For now, you only need to know what `@property` does.

A property like this is **read-only**. `crate.weight = 500` stops with an `AttributeError`, because the class only says how to read the weight, not how to set it. The value itself still lives in `self._weight`, and the methods inside the class change it there.

`space_left` isn't stored anywhere. It's worked out each time someone reads it, so it can't go out of date. If you stored it in `__init__` instead, every method that changes the weight would have to remember to update it.

Use a property for a quick question about an object. If it changes something or takes a while, make it an ordinary method, so the parentheses warn the reader.

## Hints

1. Both values can be worked out from something the drone already keeps. You don't need any new attributes in `__init__`.
2. Write each one as a method that takes only `self` and returns a value. Then put `@property` on the line above its `def`.
3. `battery` returns `self._battery`, and `battery_percent` returns `100 * self._battery / Drone.MAX_BATTERY`.

## Starter: guided

```diff
-    @property
-    def battery_percent(self):
+    # What does Python give you if you read this without parentheses?
+    def battery_percent(self):
```

## Starter: standard

```python
class Drone:
    MAX_BATTERY = 90

    def __init__(self, name, speed=40, battery=MAX_BATTERY):
        self.name = name
        self.speed = speed
        self._battery = battery

    def battery_left(self):
        return self._battery

    def charge(self, minutes):
        self._battery = min(self._battery + minutes, Drone.MAX_BATTERY)

    def fly(self, minutes):
        if minutes > self._battery:
            raise ValueError("not enough battery")
        self._battery = self._battery - minutes

    def range_km(self):
        return self._battery * self.speed / 60

    # Add battery and battery_percent here, as read-only properties.


mule = Drone("Mule", 30, 45)
print(mule.battery_left())
```

## Starter: challenge

```python
class Drone:
    MAX_BATTERY = 90

    def __init__(self, name, speed=40, battery=MAX_BATTERY):
        self.name = name
        self.speed = speed
        self._battery = battery

    def battery_left(self):
        return self._battery

    def charge(self, minutes):
        self._battery = min(self._battery + minutes, Drone.MAX_BATTERY)

    def fly(self, minutes):
        if minutes > self._battery:
            raise ValueError("not enough battery")
        self._battery = self._battery - minutes

    def range_km(self):
        return self._battery * self.speed / 60
```

## Checks

```python
def push(name):
    # Tries to set a value from outside, and says what happened.
    mule = get("Drone")("Mule", 30, 45)
    try:
        setattr(mule, name, 500)
    except AttributeError:
        return ("refused", mule.battery_left())
    return ("allowed", mule.battery_left())


expect("battery with 45 minutes left", lambda: get("Drone")("Mule", 30, 45).battery, 45, "Put @property above the method, so it's read without parentheses.")
expect("battery_percent with 45 minutes left", lambda: get("Drone")("Mule", 30, 45).battery_percent, 50.0, "Put @property above this method too.")
expect("mule.battery = 500", lambda: push("battery"), ("refused", 45), "A property with only @property can't be assigned to.")
```

## Hidden checks

```python
def after_work():
    kite = get("Drone")("Kite")
    kite.fly(72)
    low = (kite.battery, kite.battery_percent)
    kite.charge(200)
    return [low, (kite.battery, kite.battery_percent), kite.battery_left()]


expect(
    "Both gauges after a flight, then after a charge",
    after_work,
    [(18, 20.0), (90, 100.0), 90],
    "Work the values out when they're read, instead of storing them in __init__.",
)
expect("mule.battery_percent = 500", lambda: push("battery_percent"), ("refused", 45))
expect("battery_percent when the battery is empty", lambda: get("Drone")("Mule", 30, 0).battery_percent, 0.0)
```

## Solution

```python
class Drone:
    MAX_BATTERY = 90

    def __init__(self, name, speed=40, battery=MAX_BATTERY):
        self.name = name
        self.speed = speed
        self._battery = battery

    def battery_left(self):
        return self._battery

    def charge(self, minutes):
        self._battery = min(self._battery + minutes, Drone.MAX_BATTERY)

    def fly(self, minutes):
        if minutes > self._battery:
            raise ValueError("not enough battery")
        self._battery = self._battery - minutes

    def range_km(self):
        return self._battery * self.speed / 60

    @property
    def battery(self):
        return self._battery

    @property
    def battery_percent(self):
        return 100 * self._battery / Drone.MAX_BATTERY


mule = Drone("Mule", 30, 45)
print(mule.battery)
print(mule.battery_percent)
```

## Restored

The flight board shows `45`, then `50.0`, and the planners read it without a second thought. Someone tries `mule.battery = 500` again. This time Python itself says no.
