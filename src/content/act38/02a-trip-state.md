---
id: c-trip-state
kind: code
language: c
title: Set the relay thresholds
system: Timing relay
symbol: controller
scene: tests
skills: c-control
---

## Briefing

A relay must distinguish a disconnected sensor from a real overload. A zero reading is valid.

## Objective

Write `int relay(int amps, int limit)`. Return `-1` for a negative reading, `1` for a reading at or above the positive limit and `0` for every other reading.

## Concept

An `if` tests the expression in parentheses. In C, zero is false and a nonzero value is true. An early `return` ends the function, so the next condition only sees readings the first test allowed through. Use `>=` when the exact boundary belongs in the higher group.

## Hints

1. Handle the invalid reading first.
2. Try a reading exactly equal to the limit.

## Starter: guided

```diff
-    if (amps >= limit) return 1;
+    // What happens on the marked line?
+    if (amps > limit) return 1;
```

## Starter: standard

```c
int relay(int amps, int limit) {
    if (amps < 0) return -1;
    return 0;
}
```

## Starter: challenge

```c

```

## Checks

```c
expect_int("Disconnected", relay(-3, 10), -1);
expect_int("Below", relay(9, 10), 0);
expect_int("At limit", relay(10, 10), 1);
```

## Hidden checks

```c
expect_int("Surge", relay(15, 12), 1);
expect_int("Idle", relay(0, 2), 0);
```

## Solution

```c
int relay(int amps, int limit) {
    if (amps < 0) return -1;
    if (amps >= limit) return 1;
    return 0;
}
```

## Restored

The relay now trips as soon as the needle touches the line.
