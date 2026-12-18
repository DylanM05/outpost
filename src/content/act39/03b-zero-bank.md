---
id: c-zero-bank
kind: code
language: c
title: Start with a silent bank
system: Sample store
symbol: controller
scene: tests
skills: c-heap
---

## Briefing

The playback desk sums several channels before it has heard from every sensor. Unused channels must start silent.

## Objective

Write `int *bank(int count)`. For 1 to 1000 channels return an owned, zero-initialized array of that many integers. Return `NULL` for a nonpositive count or allocation failure. The caller will free the array.

## Concept

The first argument to `calloc` is the element count and the second is the size of one element. It fills the allocation with zero bytes, giving zero values for this integer array. A negative count would become a large unsigned value if passed directly. Reject it before allocating. Returning NULL for a zero count keeps the empty case predictable.

## Setup

```text
allocation-audit
```

## Hints

1. Use `sizeof(int)` for the size of one channel.
2. The channel count can exceed one.

## Starter: guided

```diff
-    return calloc(count, sizeof(int));
+    // How many channels need storage?
+    return calloc(1, sizeof(int));
```

## Starter: standard

```c
#include <stdlib.h>

int *bank(int count) {
    return NULL;
}
```

## Starter: challenge

```c

```

## Checks

```c
int *a = bank(1), *b = bank(4);
check("One channel", op_size(a) >= sizeof *a && *a == 0, "A single channel starts silent.");
check("Four channels", op_size(b) >= 4 * sizeof *b && b[0] == 0 && b[1] == 0 && b[2] == 0 && b[3] == 0, "Reserve four zeroed integers.");
free(a);
free(b);
```

## Hidden checks

```c
check("No channels", !bank(0) && !bank(-2), "Reject nonpositive counts.");
op_fail_after = 0;
check("Allocation failed", bank(15) == NULL && op_live == 0, "Return the allocation failure to the caller.");
```

## Solution

```c
#include <stdlib.h>

int *bank(int count) {
    if (count <= 0) return NULL;
    return calloc(count, sizeof(int));
}
```

## Restored

Every channel reads zero until its sensor sends a real reading.
