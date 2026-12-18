---
id: c-acknowledge
kind: code
language: c
title: Acknowledge selected warnings
system: Warning lamps
symbol: equipment
scene: tests
skills: c-bits
---

## Briefing

An operator may acknowledge several warnings at once. Repeating an acknowledgment must never turn a warning back on.

## Objective

Write `unsigned acknowledge(unsigned active, unsigned mask)`. Clear every bit selected by mask, leaving all other bits unchanged. Return the new word. For example, acknowledging mask 3 in active word 5 leaves 4.

## Concept

A mask can contain several one bits. For each bit that must be cleared, the AND operand needs a zero. For each bit that should keep its current value, it needs a one. Bitwise XOR `^` toggles bits, so repeating XOR would bring a cleared alarm back.

## Hints

1. Invert the mask with `~`.
2. Which bitwise operation keeps only the unselected active bits?

## Starter: guided

```diff
-    return active & ~mask;
+    // What if a selected warning is already off?
+    return active ^ mask;
```

## Starter: standard

```c
unsigned acknowledge(unsigned active, unsigned mask) {
    return active;
}
```

## Starter: challenge

```c

```

## Checks

```c
expect_int("Clear one active bit", acknowledge(7, 2), 5);
expect_int("Include an inactive warning", acknowledge(5, 3), 4);
```

## Hidden checks

```c
expect_int("Empty mask", acknowledge(9, 0), 9);
expect_int("Repeated request", acknowledge(acknowledge(15, 6), 6), 9);
expect_int("High bit", acknowledge(0x80000003u, 3), 2147483648);
```

## Solution

```c
unsigned acknowledge(unsigned active, unsigned mask) {
    return active & ~mask;
}
```

## Restored

The alarm board remembers which warnings still need attention.
