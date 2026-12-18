---
id: c-fuse-search
kind: code
language: c
title: Find the first blown fuse
system: Fuse rail
symbol: equipment
scene: tests
skills: c-arrays
---

## Briefing

The panel reports a zero wherever a fuse has blown. The service trolley needs the first faulty slot in rail order.

## Objective

Write `int first_blown(const int rail[], int count)`. Return the first index holding zero in the first `count` elements. Return `-1` if there is none. The count is nonnegative. Never read beyond it, even if the array has more entries.

## Concept

The caller lends the function access to the array. `const` prevents changes to the readings through this parameter. Start a loop at zero and continue while the index is strictly below the count. Returning from inside the loop stops the search immediately. A return after the loop handles a search with no match.

## Hints

1. Use `==` to test the reading.
2. Check slot zero before moving on to the second slot.

## Starter: guided

```diff
-    for (int i = 0; i < count; i++) {
+    // Which index names the first fuse?
+    for (int i = 1; i < count; i++) {
```

## Starter: standard

```c
int first_blown(const int rail[], int count) {
    return -1;
}
```

## Starter: challenge

```c

```

## Checks

```c
int a[] = {5, 0, 0};
int b[] = {0, 3};
expect_int("First of two faults", first_blown(a, 3), 1);
expect_int("Fault at entry", first_blown(b, 2), 0);
```

## Hidden checks

```c
int a[] = {3, 5, 0};
expect_int("Ignore spare slot", first_blown(a, 2), -1);
expect_int("Empty rail", first_blown(a, 0), -1);
expect_int("Final slot", first_blown(a, 3), 2);
```

## Solution

```c
int first_blown(const int rail[], int count) {
    for (int i = 0; i < count; i++) {
        if (rail[i] == 0) return i;
    }
    return -1;
}
```

## Restored

The trolley stops at the first break in the circuit.
