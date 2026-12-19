---
id: inspect-the-mask-patch
title: Inspect the mask patch
system: Byte decoder
symbol: instrument
scene: tests
skills: encoding, reading-code
inspect: unstated
---

## Briefing

The radio crew split a status byte into two numbers. A teammate isn't sure about the shift. Check the patch before the next transmission.

## Objective

Each input byte `b` is a number from 0 to 255. Flag any line that breaks these rules, or choose **No faults** if they all hold.

- `low_nibble(b)` returns the value of the right four bits.
- `high_nibble(b)` returns the value of the left four bits.
- `set_flag(b, bit)` turns on the chosen bit and keeps every other bit as it was. Count from 0 at the right to 7 at the left.

For `0xAB`, the low and high values are `11` and `10`. Setting bit 3 of `1` should give `9`.

## Concept

A **nibble** is half a byte, or four bits. A **mask** selects the bits you care about. Write `0xAB` as `1010 1011` on paper.

- `&` keeps a 1 only where both numbers have a 1. The mask `0x0F` is `0000 1111`.
- `>> 4` moves the bits four places right, dropping the ones that fall off. `<<` moves them left and fills the gap with zeros.
- `|` gives a 1 wherever either number has a 1. That lets you turn on a bit without turning any others off.

## Hints

1. Compare each printed number with the example. Then try a byte with every bit on.
2. After shifting `1010 1011` four places right, which group is left?
3. The shift leaves `1010`, or 10. Setting bit 3 combines `0001` and `1000` to give `1001`. If every rule holds, choose **No faults**.

## Starter

```python
def low_nibble(b):
    return b & 0x0F


def high_nibble(b):
    return (b >> 4) & 0x0F


def set_flag(b, bit):
    return b | (1 << bit)


print(low_nibble(0xAB))
print(high_nibble(0xAB))
print(set_flag(1, 3))
```

## Faults

```text
none
```

## Checks

```python
expect("low nibble", lambda: get("low_nibble")(0xAB), 0x0B)
expect("high nibble", lambda: get("high_nibble")(0xAB), 0x0A)
expect("set flag", lambda: get("set_flag")(0x01, 3), 0x09)
```

## Hidden checks

```python
expect("left four bits set", lambda: get("high_nibble")(0xF0), 15)
expect("right four bits clear", lambda: get("low_nibble")(0xF0), 0)
expect("flag already set", lambda: get("set_flag")(255, 3), 255)
expect("leftmost flag", lambda: get("set_flag")(0, 7), 128)
```

## Solution

```python
def low_nibble(b):
    return b & 0x0F


def high_nibble(b):
    return (b >> 4) & 0x0F


def set_flag(b, bit):
    return b | (1 << bit)


print(low_nibble(0xAB))
print(high_nibble(0xAB))
print(set_flag(1, 3))
```

## Restored

The crew sends the status byte on time. You checked the shift and left working code alone.
