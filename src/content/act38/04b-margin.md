---
id: c-margin
kind: code
language: c
title: Read the remaining margin
system: Breaker desk
symbol: controller
scene: tests
skills: c-records
---

## Briefing

The breaker desk needs one number per row so the operator can spot a line running above its limit.

## Objective

Define `Breaker` as a struct typedef with two `int` fields, `amps` then `limit`. Write `int margin(Breaker b)`. Return the limit minus the current reading. Preserve negative margins.

## Concept

A function can take a complete struct by value. Its parameter is a copy. Access the fields with `b.amps` and `b.limit`. Keep the type definition before the function so the compiler knows which fields exist. A struct typedef ends with a semicolon.

## Hints

1. Start with the configured limit.
2. A 12 amp reading on a 10 amp line has a margin of -2.

## Starter: guided

```diff
-    return b.limit - b.amps;
+    // Which order makes spare capacity positive?
+    return b.amps - b.limit;
```

## Starter: standard

```c
typedef struct {
    int amps;
    int limit;
} Breaker;

int margin(Breaker b) {
    return 0;
}
```

## Starter: challenge

```c
typedef struct {
    int amps;
    int limit;
} Breaker;
```

## Checks

```c
Breaker full = {9, 9}, light = {4, 10};
expect_int("No room", margin(full), 0);
expect_int("Spare room", margin(light), 6);
```

## Hidden checks

```c
Breaker surge = {12, 10}, off = {0, 8};
expect_int("Overload", margin(surge), -2);
expect_int("No load", margin(off), 8);
```

## Solution

```c
typedef struct {
    int amps;
    int limit;
} Breaker;

int margin(Breaker b) {
    return b.limit - b.amps;
}
```

## Restored

The desk sorts overloaded lines to the top of the service queue.
