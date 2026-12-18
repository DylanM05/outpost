---
id: c-archive-grow
kind: code
language: c
title: Grow the sample buffer
system: Archive builder
symbol: instrument
scene: tests
skills: c-heap
---

## Briefing

The recorder needs more space during playback. A failed request must leave every stored sample available.

## Objective

Keep `Archive`. Write `int reserve(Archive *a, int need)`. Return 0 for a null archive. If it already has enough capacity, return 1 without allocating. Otherwise grow the block to exactly `need` integers, preserving the count and existing samples. Return 1 on success. On allocation failure return 0 with every field unchanged. Sizes range from zero to 1000. An empty archive can start with a null data pointer.

## Concept

A positive-size `realloc` request can move the allocation. On success use only its returned pointer. On failure the old block remains valid. Save the result in a temporary pointer until you know which case occurred. `realloc(NULL, bytes)` works like `malloc(bytes)`. Do not read the uninitialized extra space before storing new samples.

## Setup

```text
allocation-audit
```

## Hints

1. Check capacity before requesting any memory.
2. Only publish the new pointer and capacity after the allocation succeeds.

## Starter: guided

```diff
-    if (!next) return 0;
+    // What should the caller hear if growth fails?
+    if (!next) return 1;
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct {
    int *data;
    int count;
    int capacity;
} Archive;

int reserve(Archive *a, int need) {
    return 0;
}
```

## Starter: challenge

```c
#include <stdlib.h>

typedef struct {
    int *data;
    int count;
    int capacity;
} Archive;
```

## Checks

```c
Archive a = {malloc(sizeof(int)), 1, 1};
a.data[0] = 42;
check("Grow to four", reserve(&a, 4) == 1 && a.capacity == 4 && op_size(a.data) >= 4 * sizeof(int), "Publish the new capacity and pointer.");
check("Keep samples", a.count == 1 && op_size(a.data) >= sizeof(int) && a.data[0] == 42, "Do not change the existing recording.");
int *old = a.data;
op_fail_after = 0;
check("Memory shortage", reserve(&a, 6) == 0 && a.data == old && a.capacity == 4, "Report failure without changing the previous block.");
op_fail_after = -1;
free(a.data);
```

## Hidden checks

```c
Archive a = {0};
check("First allocation", reserve(&a, 3) == 1 && a.capacity == 3 && !a.count && op_size(a.data) >= 3 * sizeof(int), "An empty archive can grow.");
int calls = op_calls;
check("No growth needed", reserve(&a, 3) && reserve(&a, 1) && op_calls == calls && a.capacity == 3, "No new request or shrinking.");
free(a.data);
check("Clean shutdown", !reserve(NULL, 1) && !op_live && !op_invalid, "Release only valid memory.");
```

## Solution

```c
#include <stdlib.h>

typedef struct {
    int *data;
    int count;
    int capacity;
} Archive;

int reserve(Archive *a, int need) {
    if (!a) return 0;
    if (need <= a->capacity) return 1;
    int *next = realloc(a->data, need * sizeof *next);
    if (!next) return 0;
    a->data = next;
    a->capacity = need;
    return 1;
}
```

## Restored

The playback continues on the previous block when a larger one is unavailable.
