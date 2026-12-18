---
id: c-stack-range
kind: code
language: c
title: Return a durable range
system: Frame recorder
symbol: equipment
scene: tests
skills: c-records
---

## Briefing

The logger needs the smallest and largest readings long after the scanning function returns. The record fits in two integers.

## Objective

Keep the supplied `Range`. Write `Range bounds(const int data[], int count)`. Return the minimum and maximum by value. Return a pair of zeros when count is zero. The count is nonnegative.

## Concept

An automatic local variable lives until you leave its block. Returning its address would give the caller a pointer to an expired object. Returning a small struct by value instead gives the caller its own usable result. Seed both fields from the first reading only after checking the length.

## Hints

1. There may be no reading at index zero.
2. A negative maximum is possible. Start with a real reading.

## Starter: guided

```diff
-    r.low = r.high = data[0];
+    // Where does the initial upper bound come from?
+    r.low = data[0];
```

## Starter: standard

```c
typedef struct { int low, high; } Range;

Range bounds(const int data[], int count) {
    Range r = {0, 0};
    return r;
}
```

## Starter: challenge

```c
typedef struct { int low, high; } Range;
```

## Checks

```c
int v[] = {4, 2, 11}, w[] = {-3, -1, -7};
Range a = bounds(v, 3), b = bounds(w, 3);
check("Mixed order", a.low == 2 && a.high == 11, "Include the last reading.");
check("Below zero", b.low == -7 && b.high == -1, "Zero was never recorded.");
```

## Hidden checks

```c
int v[] = {9};
Range a = bounds(v, 0), b = bounds(v, 1);
check("Empty", a.low == 0 && a.high == 0, "Both fields should be zero.");
check("One sample", b.low == 9 && b.high == 9, "A lone reading sets both bounds.");
```

## Solution

```c
typedef struct { int low, high; } Range;

Range bounds(const int data[], int count) {
    Range r = {0, 0};
    if (count == 0) return r;
    r.low = r.high = data[0];
    for (int i = 1; i < count; i++) {
        if (data[i] < r.low) r.low = data[i];
        if (data[i] > r.high) r.high = data[i];
    }
    return r;
}
```

## Restored

The recovered range stays valid after the scan completes.
