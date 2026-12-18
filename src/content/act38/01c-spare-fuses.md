---
id: c-spare-fuses
kind: code
language: c
title: Count loose fuses
system: Current meter
symbol: instrument
scene: tests
skills: c-values
---

## Briefing

The storekeeper packs replacement fuses into trays. A separate drawer holds the loose ones.

## Objective

Write `int loose(int count, int capacity)`. Return how many fuses remain after filling as many complete trays as possible. The count is nonnegative and each tray holds at least one fuse. With 17 fuses and capacity 6 the drawer gets 5.

## Concept

Division of two positive integers gives the number of whole groups. The remainder operator `%` tells you what was left after making those groups. For example, `11 / 4` gives 2 and `11 % 4` gives 3. The two results account for all eleven items because `2 * 4 + 3` is 11.

## Hints

1. The drawer is empty after an exact fill.
2. The result should always be smaller than capacity.

## Starter: guided

```diff
-    return count % capacity;
+    // Does the drawer hold whole trays or the remainder?
+    return count / capacity;
```

## Starter: standard

```c
int loose(int count, int capacity) {
    return count;
}
```

## Starter: challenge

```c

```

## Checks

```c
expect_int("No fuses", loose(0, 4), 0);
expect_int("Partial tray", loose(17, 6), 5);
```

## Hidden checks

```c
expect_int("Exact fit", loose(12, 4), 0);
expect_int("Only loose fuses", loose(3, 5), 3);
```

## Solution

```c
int loose(int count, int capacity) {
    return count % capacity;
}
```

## Restored

The crew can find the spares without opening sealed trays.
