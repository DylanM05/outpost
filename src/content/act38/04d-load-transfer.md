---
id: c-load-transfer
kind: code
language: c
title: Authorize a load increase
system: Breaker desk
symbol: controller
scene: tests
skills: c-records
---

## Briefing

A crew can connect extra lights only when their line has enough capacity. Failed requests must leave the live record untouched.

## Objective

Use the same `Breaker` typedef with `int amps` then `int limit`. Write `int add_load(Breaker *b, int extra)`. Return 0 for a null pointer, a negative request or a request that would exceed the limit. Otherwise add the request to `amps` and return 1. Leave `limit` alone. Readings start between zero and the limit.

## Concept

For a pointer to a struct, `b->amps` is shorthand for `(*b).amps`. Use `||` for logical OR. C evaluates the left side first and skips the right when the left already succeeds. This lets you check a pointer before using it. Comparing a request to remaining capacity also avoids overflowing a sum on an oversized request.

## Hints

1. Reject invalid inputs before any field changes.
2. If the request is exactly the remaining margin, it fits.

## Starter: guided

```diff
-    if (!b || extra < 0 || extra > b->limit - b->amps) return 0;
+    // Can the crew use every last amp?
+    if (!b || extra < 0 || extra >= b->limit - b->amps) return 0;
```

## Starter: standard

```c
typedef struct {
    int amps;
    int limit;
} Breaker;

int add_load(Breaker *b, int extra) {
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
Breaker a = {3, 10}, b = {2, 5};
check("Ordinary request", add_load(&a, 2) == 1 && a.amps == 5, "3 plus 2 should leave 5 amps.");
check("Exact fit", add_load(&b, 3) == 1 && b.amps == 5, "Allow the last 3 amps.");
check("Overload", add_load(&a, 9) == 0 && a.amps == 5, "Reject the load without changing the reading.");
```

## Hidden checks

```c
Breaker a = {2, 9};
expect_int("Missing line", add_load(NULL, 1), 0);
expect_int("Invalid request", add_load(&a, -1), 0);
check("Keep both fields", a.amps == 2 && a.limit == 9, "Rejected loads must leave the record intact.");
check("Enormous request", add_load(&a, 2147483647) == 0 && a.amps == 2, "Compare the request to the remaining capacity. Adding first can overflow.");
check("Accept zero", add_load(&a, 0) == 1 && a.amps == 2 && a.limit == 9, "Zero fits.");
```

## Solution

```c
typedef struct {
    int amps;
    int limit;
} Breaker;

int add_load(Breaker *b, int extra) {
    if (!b || extra < 0 || extra > b->limit - b->amps) return 0;
    b->amps += extra;
    return 1;
}
```

## Restored

The crew connects the work lights without overloading the line.
