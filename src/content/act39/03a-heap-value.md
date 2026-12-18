---
id: c-heap-value
kind: code
language: c
title: Keep one sample alive
system: Sample store
symbol: controller
scene: tests
skills: c-heap
---

## Briefing

The recorder receives a value before the playback desk connects. Give the desk its own stored sample to read later.

## Objective

Write `int *capture(int value)` using `<stdlib.h>`. Allocate one integer on the heap, initialize it with the input and return its address. Return `NULL` on allocation failure. The caller owns each successful result and will free it.

## Concept

An allocation on the heap survives the call that made it. `malloc(sizeof *p)` requests exactly enough bytes for the object pointed to by `p`. The `sizeof` expression here computes the size from the type and does not read through the pointer. Check the result before writing. The memory starts uninitialized.

These recorder exercises track allocations. Some checks deliberately make an allocation fail to verify that the caller keeps control.

## Setup

```text
allocation-audit
```

## Hints

1. Use an int pointer to hold the result of malloc.
2. Assign through the pointer only if it is non-null.

## Starter: guided

```diff
-    if (p) *p = value;
+    // Which reading should be stored in this new block?
+    if (p) *p = 0;
```

## Starter: standard

```c
#include <stdlib.h>

int *capture(int value) {
    return NULL;
}
```

## Starter: challenge

```c

```

## Checks

```c
int *p = capture(37);
check("Heap storage", op_size(p) >= sizeof *p, "Allocate space for one int.");
check("Recorded reading", op_size(p) >= sizeof *p && *p == 37, "Store 37 in the allocated integer.");
free(p);
```

## Hidden checks

```c
int *a = capture(-8), *b = capture(17);
check("Independent samples", op_size(a) >= sizeof *a && op_size(b) >= sizeof *b && a != b && *a == -8 && *b == 17, "Create a fresh sample on each call.");
if (a != b) free(b);
free(a);
op_fail_after = 0;
check("Out of memory", capture(4) == NULL && op_live == 0 && op_invalid == 0, "Return NULL without leaking memory.");
```

## Solution

```c
#include <stdlib.h>

int *capture(int value) {
    int *p = malloc(sizeof *p);
    if (p) *p = value;
    return p;
}
```

## Restored

The playback desk reads its sample after the capture function returns.
