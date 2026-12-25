---
id: c-arena-take
kind: code
language: c
title: Reserve a run of bytes
system: Scratch arena
symbol: controller
scene: tests
skills: c-arenas
---

## Briefing

The caption queue knows exactly how many bytes its next message needs. Allocate from the supplied scratch area without visiting the heap.

## Objective

Keep the supplied definitions. Write `unsigned char *take(Arena *a, size_t n)`. Return the next n bytes and advance used by n. Reject a missing arena, null base, zero size or insufficient room with NULL and no cursor change. An initialized arena has used at most capacity. A request may fill the arena exactly.

## Concept

An unsigned char pointer advances one byte at a time. Save the current position before moving the cursor. A test like `n > capacity - used` avoids overflowing a sum when n is very large. The arena already owns the storage. Never call free on one of its returned slices.

## Setup

```text
allocation-audit
```

## Hints

1. Compare the request to the remaining space.
2. A successful reservation starts at the previous value of used.

## Starter: guided

```diff
-    if (!a || !a->base || !n || n > a->capacity - a->used) return NULL;
+    // Does an exact fit leave a valid reservation?
+    if (!a || !a->base || !n || n >= a->capacity - a->used) return NULL;
```

## Starter: standard

```c
#include <stddef.h>

typedef struct {
    unsigned char *base;
    size_t capacity;
    size_t used;
} Arena;

unsigned char *take(Arena *a, size_t n) {
    return NULL;
}
```

## Starter: challenge

```c
#include <stddef.h>

typedef struct {
    unsigned char *base;
    size_t capacity;
    size_t used;
} Arena;
```

## Checks

```c
unsigned char bytes[9];
Arena a = {bytes, 9, 1};
check("First run", take(&a, 3) == bytes + 1 && a.used == 4, "Reserve offsets 1 through 3.");
check("Exact fit", take(&a, 5) == bytes + 4 && a.used == 9, "Use the final five bytes.");
```

## Hidden checks

```c
unsigned char bytes[8];
Arena a = {bytes, 8, 4}, empty = {0}, unset = {NULL, 8, 0};
check("No room", !take(&a, 5) && !take(&a, (size_t)-1) && a.used == 4, "Reject oversized requests before adding.");
check("Null base", !take(&unset, 1) && unset.used == 0, "Reject an arena without storage and leave its cursor alone.");
check("Missing storage", !take(NULL, 1) && !take(&empty, 1) && !take(&a, 0) && a.used == 4 && !op_calls, "Use only the supplied memory.");
```

## Solution

```c
#include <stddef.h>

typedef struct {
    unsigned char *base;
    size_t capacity;
    size_t used;
} Arena;

unsigned char *take(Arena *a, size_t n) {
    if (!a || !a->base || !n || n > a->capacity - a->used) return NULL;
    unsigned char *start = a->base + a->used;
    a->used += n;
    return start;
}
```

## Restored

Each caption now receives its own non-overlapping slice.
