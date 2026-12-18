---
id: c-sample-rate
kind: code
language: c
title: Keep the fractional reading
system: Current meter
symbol: instrument
scene: tests
skills: c-values
---

## Briefing

A sampler divides the number of pulses by elapsed seconds. It currently loses every fraction of a pulse per second.

## Objective

Write `double rate(int pulses, int seconds)`. Return the number of pulses per second, keeping fractions. Seconds is positive. Five pulses in two seconds give 2.5.

## Concept

The compiler decides how to divide based on the two operands. Even in `double x = 3 / 2;` it first performs integer division, then stores 1.0. Casting either input with `(double)` before the operation makes the division floating point. Casting the quotient afterwards is too late.

## Hints

1. One floating-point operand is enough.
2. Convert the pulse count before the slash.

## Starter: guided

```diff
-    return (double)pulses / seconds;
+    // When does the division decide which type to use?
+    return pulses / seconds;
```

## Starter: standard

```c
double rate(int pulses, int seconds) {
    return 0.0;
}
```

## Starter: challenge

```c

```

## Checks

```c
check("Whole rate", rate(12, 3) == 4.0, "12 pulses in 3 seconds give 4.");
check("Half pulse", rate(5, 2) == 2.5, "Keep the half pulse.");
```

## Hidden checks

```c
check("Slow signal", rate(1, 8) == 0.125, "Keep rates below one.");
check("Quiet line", rate(0, 8) == 0.0, "Zero pulses give zero.");
```

## Solution

```c
double rate(int pulses, int seconds) {
    return (double)pulses / seconds;
}
```

## Restored

The meter can pick up even a slow heartbeat on the return line.
