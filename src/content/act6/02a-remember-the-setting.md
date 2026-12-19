---
id: remember-the-setting
kind: predict
title: Remember the setting
system: Memo desk
symbol: instrument
scene: console
skills: functional, reading-code
---

## Briefing

At the memo desk, sensors are calibrated by building specialized checker functions from a shared factory. Each checker remembers the threshold it was made with, even long after the factory function has returned. Trace what two checkers print when they run side by side.

## Objective

Pair each returned checker with the label and limit in effect when it was created. Type each line exactly as it prints.

## Concept

A function defined *inside* another function can read variables from the outer function. Even after the outer function finishes, the inner function remembers those variables. That combination — an inner function together with its remembered outer variables — is called a **closure**.

```python
def make_adder(step):
    def add(value):
        return value + step
    return add
```

Each call to `make_adder` creates a fresh inner function with its own `step`. Calling `make_adder(2)` and `make_adder(10)` gives two independent functions that do not overwrite each other.

## Hints

1. Each checker remembers its own label and limit.
2. Compare 60 with the wind limit of 50 and the gust limit of 80.
3. Follow the matching return statement and keep the punctuation in each f-string.

## Program

```python
def make_threshold(label, limit):
    def check(reading):
        if reading >= limit:
            return f"{label}: high ({reading})"
        return f"{label}: ok ({reading})"
    return check


wind_alert = make_threshold("wind", 50)
gust_alert = make_threshold("gust", 80)

print(wind_alert(60))
print(gust_alert(60))
print(gust_alert(85))
```

## Output

```text
wind: high (60)
gust: ok (60)
gust: high (85)
```

## Restored

Each checker holds onto the threshold it was built with, cleanly separated from the others.
