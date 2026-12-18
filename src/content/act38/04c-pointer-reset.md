---
id: c-pointer-reset
kind: code
language: c
title: Reset a live counter
system: Breaker desk
symbol: controller
scene: tests
skills: c-records
---

## Briefing

The desk resets its local copy after every inspection. The counter on the rail still shows yesterday’s faults.

## Objective

Write `int reset(int *counter)`. If the pointer is null, return `-1`. Otherwise return the old count and set the caller’s count to zero. Counts are nonnegative.

## Concept

A pointer holds an address. With `int count = 7;` the expression `&count` gives its address. A parameter `int *p` can receive it. Reading `*p` retrieves the value at that address. Assigning to `*p` changes the caller’s value.

A null pointer identifies no object. Guard with `if (!p)` before accessing the object. Keep a copy of the old number if you need it after a write.

## Hints

1. Store the old count before clearing it.
2. The caller needs to see the change when you return.

## Starter: guided

```diff
-    *counter = 0;
+    // Are you replacing the address or the number at that address?
+    counter = 0;
```

## Starter: standard

```c
int reset(int *counter) {
    if (!counter) return -1;
    return 0;
}
```

## Starter: challenge

```c

```

## Checks

```c
int n = 8;
expect_int("Return old count", reset(&n), 8);
expect_int("Clear caller’s count", n, 0);
```

## Hidden checks

```c
int n = 0;
expect_int("Already clear", reset(&n), 0);
expect_int("Missing counter", reset(NULL), -1);
```

## Solution

```c
int reset(int *counter) {
    if (!counter) return -1;
    int previous = *counter;
    *counter = 0;
    return previous;
}
```

## Restored

The rail and the desk both start the new shift at zero.
