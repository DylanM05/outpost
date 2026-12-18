---
id: c-trim-peaks
kind: code
language: c
title: Trim a batch in place
system: Fuse rail
symbol: equipment
scene: tests
skills: c-arrays
---

## Briefing

The calibration unit can only accept a limited range. Clip the peaks in its existing input buffer and report how many readings changed.

## Objective

Write `int trim(int values[], int count, int ceiling)`. Replace every reading above the ceiling with the ceiling itself and return the number changed. Only the first `count` entries belong to the batch. The count can be zero.

## Concept

An array parameter gives the function access to the caller’s storage. A statement such as `values[i] = 5;` writes to that storage. Keep the number of changed entries in a separate local variable. The loop index counts visits, including readings you left alone.

## Hints

1. Change a reading and increment the counter in the same block.
2. A reading already at the ceiling needs no change.

## Starter: guided

```diff
-        if (values[i] > ceiling) {
+        // Which readings actually change?
+        if (values[i] >= ceiling) {
```

## Starter: standard

```c
int trim(int values[], int count, int ceiling) {
    int changed = 0;
    return changed;
}
```

## Starter: challenge

```c

```

## Checks

```c
int v[] = {7, 5, 4, 9};
expect_int("One peak", trim(v, 3, 5), 1);
check("Batch only", v[0] == 5 && v[1] == 5 && v[2] == 4 && v[3] == 9, "Only the 7 should change.");
```

## Hidden checks

```c
int v[] = {2, 3, -1};
expect_int("Empty batch", trim(v, 0, 0), 0);
expect_int("Two peaks", trim(v, 3, 0), 2);
check("Keep negative", v[0] == 0 && v[1] == 0 && v[2] == -1, "Preserve readings below zero.");
```

## Solution

```c
int trim(int values[], int count, int ceiling) {
    int changed = 0;
    for (int i = 0; i < count; i++) {
        if (values[i] > ceiling) {
            values[i] = ceiling;
            changed++;
        }
    }
    return changed;
}
```

## Restored

The calibration unit reads the corrected batch directly from the rail.
