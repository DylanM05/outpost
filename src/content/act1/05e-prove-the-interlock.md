---
id: prove-the-interlock
title: Prove the interlock
system: Power router
symbol: controller
scene: tests
skills: testing, conditionals
---

## Briefing

Before anyone steps into the airlock, the crew wants to see the door stay shut when someone is inside.

## Objective

The game has already loaded `can_open`. Write tests for it using `assert`. Check that the door stays shut with good pressure, someone inside and no override.

Press **Run** to try your tests on the working code and on one broken version that ignores the crew. Your tests must pass on the working code and fail on the broken version.

## Concept

A **test** is code that checks what other code does. Start a line with `assert`, then write something you expect to be true.

```python
assert can_open(True, False, False) == True
```

Here the pressure is good, the airlock is empty and there's no override. The door should open, so we expect `True`. The `==` checks whether the answer matches.

If the check is true, Python goes on to the next line. If it's false, Python stops with an `AssertionError` on that line.

A useful test fails when the code gets the answer wrong. The game tries your tests on broken versions without showing you their code, so you can see which mistakes your tests catch.

## Setup

```text
python-tests
```

## Subject

```python
def can_open(pressure_ok, crew_inside, override):
    return (pressure_ok and not crew_inside) or override
```

## Hints

1. Copy the example from the lesson. Change the second value inside the parentheses and decide what the answer should be.
2. With crew inside, `crew_inside` is `True`.
3. `assert can_open(True, True, False) == False`.

## Starter: guided

```python
assert can_open(True, False, False) == True
# Check: with crew inside and no override, the door stays shut.
```

## Starter: standard

```python
# Check: with crew inside and no override, the door stays shut.
```

## Starter: challenge

```python
```

## Checks

```python
caught(1, "pressure_ok and not crew_inside", "pressure_ok", "Version 1 forgets someone. What should happen when crew are inside and there's no override?")
```

## Solution

```python
assert can_open(True, False, False) == True
assert can_open(True, True, False) == False
assert can_open(False, True, True) == True
```

## Restored

The crew watches the door stay shut during the drill. They sign off on the airlock and head outside.
