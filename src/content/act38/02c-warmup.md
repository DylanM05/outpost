---
id: c-warmup
kind: code
language: c
title: Sum a rising pulse train
system: Timing relay
symbol: controller
scene: tests
skills: c-control
---

## Briefing

Each warmup pulse lasts one millisecond longer than the one before it. The controller needs the total delay.

## Objective

Write `int warmup(int pulses)`. Pulse one lasts 1 ms, pulse two lasts 2 ms and so on. Return the total length in milliseconds for 0 to 100 pulses. Three pulses take 6 ms.

## Concept

A `for` loop puts the starting state, test and update in one place. In `for (int i = 1; i <= 4; i++)` the body sees 1, 2, 3 and 4. Declare an accumulator before the loop so it survives all four passes. Add each duration exactly once.

## Hints

1. Before the first pulse the total is zero.
2. Check which pulse the final iteration includes.

## Starter: guided

```diff
-    for (int i = 1; i <= pulses; i++) {
+    // Does the last pulse contribute its full duration?
+    for (int i = 1; i < pulses; i++) {
```

## Starter: standard

```c
int warmup(int pulses) {
    int total = 0;
    return total;
}
```

## Starter: challenge

```c

```

## Checks

```c
expect_int("No pulses", warmup(0), 0);
expect_int("Three pulses", warmup(3), 6);
```

## Hidden checks

```c
expect_int("Single pulse", warmup(1), 1);
expect_int("Maximum", warmup(100), 5050);
```

## Solution

```c
int warmup(int pulses) {
    int total = 0;
    for (int i = 1; i <= pulses; i++) {
        total += i;
    }
    return total;
}
```

## Restored

The relay closes on time without cutting the last pulse short.
