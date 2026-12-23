---
id: flight-records
title: Let Python write the methods
system: Name plates
symbol: controller
scene: tests
skills: classes, polymorphism
---

## Briefing

The planners want a record of every flight: which drone flew, how far, and for how long. A flight record doesn't do much. It mostly holds three values. Writing `__init__`, a readable printout and `__eq__` by hand for a class like that is a lot of typing, and Python can do it for you.

## Objective

1. Write a dataclass `Flight` with three fields, in this order: `drone` (a `str`), `km` (a `float`), and `minutes` (an `int`, which is `30` unless told otherwise).
2. Give it a method `speed()` that returns the average speed in km/h, as a `float`.
3. Write a function `total_km(flights)` that takes a list of `Flight` objects and returns the total distance, or `0` for an empty list.

Add type hints to `total_km`: one for `flights`, and one for what it returns.

```python
trip = Flight("Kite", 12)
print(trip)                       # Flight(drone='Kite', km=12, minutes=30)
trip.speed()                      # 24.0
trip == Flight("Kite", 12, 30)    # True
total_km([trip, Flight("Wren", 20, 45)])  # 32
```

## Concept

A **type hint** says what kind of value goes somewhere. Put it after a colon, and put the type a function returns after `->`:

```python
def label_text(label: str, count: int) -> str:
    return f"{label} x{count}"
```

Python doesn't check hints when the program runs. They're for people reading the code, and for editors and other tools that can spot a mistake before you run anything. For a list, name what's in it: `list[int]` is a list of whole numbers.

A **dataclass** is a class whose main job is to hold data. List its fields with type hints, and `@dataclass` writes the usual methods for you:

```python
from dataclasses import dataclass


@dataclass
class Crate:
    label: str
    weight: int
    sealed: bool = True

    def is_heavy(self) -> bool:
        return self.weight > 20
```

You get:

- an `__init__` that takes the fields in that order, so `Crate("fuel", 40)` works
- a printout that shows every field: `Crate(label='fuel', weight=40, sealed=True)`
- an `__eq__` that compares every field

That last one isn't always what you want. Two records of the same drone should be equal by name alone, which is why you wrote `Drone`'s `__eq__` yourself. Two flights are the same record only if everything matches.

Here the hints do matter to Python in one way. A name without a hint isn't a field, so `@dataclass` leaves it out of `__init__` and the printout.

Fields with a default go last, like parameters with a default. You can still add your own methods, and they use `self` as usual.

## Hints

1. Start with the import and the decorator, then the class with one line for each field. There's no `__init__` to write.
2. Each field is a name, a colon and a type. The last one also has `= 30`. For `speed()`, how many km would the drone cover in 60 minutes?
3. The fields are `drone: str`, `km: float` and `minutes: int = 30`. `speed` returns `self.km * 60 / self.minutes`. The function starts `def total_km(flights: list[Flight]) -> float:`.

## Starter: guided

```diff
-    minutes: int = 30
+    # The printout leaves this one out. What do the other fields have?
+    minutes = 30
```

## Starter: standard

```python
from dataclasses import dataclass


# Make this a dataclass with the fields drone, km and minutes.
class Flight:
    def speed(self) -> float:
        # Return the average speed in km/h.
        return 0.0


def total_km(flights):
    # Add type hints above, and return the total distance here.
    return 0
```

## Starter: challenge

```python
```

## Checks

```python
from dataclasses import is_dataclass

check("Flight is a dataclass", lambda: is_dataclass(get("Flight")), "Import dataclass, and put @dataclass above the class.")
expect("Speed of 12 km in the default 30 minutes", lambda: get("Flight")("Kite", 12).speed(), 24.0)
expect(
    "The printout of Flight('Kite', 12)",
    lambda: repr(get("Flight")("Kite", 12)),
    "Flight(drone='Kite', km=12, minutes=30)",
    "Give all three fields a type hint, in the order drone, km, minutes.",
)
expect("total_km of two flights", lambda: get("total_km")([get("Flight")("Kite", 12), get("Flight")("Wren", 20)]), 32)
```

## Hidden checks

```python
def same(*others):
    trip = get("Flight")("Kite", 12)
    return [trip == get("Flight")(*other) for other in others]


expect("Equal only when every field matches", lambda: same(("Kite", 12, 30), ("Wren", 12, 30), ("Kite", 13, 30), ("Kite", 12, 31)), [True, False, False, False])
expect("Speed of 20 km in 45 minutes", lambda: round(get("Flight")("Wren", 20, 45).speed(), 3), 26.667)
expect("total_km([])", lambda: get("total_km")([]), 0)
check(
    "total_km has type hints",
    lambda: "return" in get("total_km").__annotations__ and len(get("total_km").__annotations__) == 2,
    "Add a hint after flights, and another after -> at the end of the def line.",
)
```

## Solution

```python
from dataclasses import dataclass


@dataclass
class Flight:
    drone: str
    km: float
    minutes: int = 30

    def speed(self) -> float:
        return self.km * 60 / self.minutes


def total_km(flights: list[Flight]) -> float:
    total = 0
    for flight in flights:
        total += flight.km
    return total


trip = Flight("Kite", 12)
print(trip)
print(trip.speed())
print(total_km([trip, Flight("Wren", 20)]))
```

## Restored

Every flight gets a record that prints clearly and compares correctly, from a class with three lines of fields. The planners start asking what else you can keep records of.
