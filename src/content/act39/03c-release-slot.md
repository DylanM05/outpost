---
id: c-release-slot
kind: code
language: c
title: Release the playback slot
system: Sample store
symbol: controller
scene: tests
skills: c-ownership
---

## Briefing

Two shutdown paths both close the playback slot. The second call must be harmless.

## Objective

Write `void close_slot(int **slot)`. A non-null slot points to an owning variable holding an allocated integer or NULL. Release its allocation and clear that variable. A null slot and an already empty slot are both valid inputs.

## Concept

With `int *sample` in the caller, `&sample` has type `int **`. Dereferencing it once gives access to the pointer variable itself. Call `free` on the allocated address, then immediately store `NULL` in the owning variable. A call to `free(NULL)` does nothing. Other borrowed pointers into the released block must no longer be used.

## Setup

```text
allocation-audit
```

## Hints

1. Guard the outer pointer before reading the slot.
2. Changing the local parameter alone would leave the owner unchanged.

## Starter: guided

```diff
-    free(*slot);
+    // Which pointer actually owns the allocation?
+    free(NULL);
```

## Starter: standard

```c
#include <stdlib.h>

void close_slot(int **slot) {
    if (!slot) return;
}
```

## Starter: challenge

```c

```

## Checks

```c
int *p = malloc(sizeof *p);
close_slot(&p);
check("Clear the variable", p == NULL, "Set the caller’s pointer to NULL.");
check("Release the allocation", op_live == 0 && op_invalid == 0, "Free the owned block before clearing the pointer.");
```

## Hidden checks

```c
int *p = NULL;
close_slot(NULL);
close_slot(&p);
p = malloc(sizeof *p);
close_slot(&p);
if (!p) close_slot(&p);
check("Repeated shutdown", !p && op_live == 0 && op_invalid == 0, "An empty slot must stay empty.");
```

## Solution

```c
#include <stdlib.h>

void close_slot(int **slot) {
    if (!slot) return;
    free(*slot);
    *slot = NULL;
}
```

## Restored

The recorder can take either shutdown path without leaking the slot.
