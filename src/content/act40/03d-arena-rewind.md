---
id: c-arena-rewind
kind: code
language: c
title: Rewind one batch
system: Scratch arena
symbol: controller
scene: tests
skills: c-arenas
---

## Briefing

A partially decoded batch has a bad checksum. Earlier data must remain available and discarded bytes must be cleared before reuse.

## Objective

Keep the supplied definitions. Write `int rewind_batch(Arena *a, size_t mark)` for a valid arena. Return 0 without changes when mark is greater than used. Otherwise clear each byte from mark through used minus one, set used to mark and return 1. A mark of zero wipes every reservation. Leave unreserved storage alone.

## Concept

Save the cursor before starting a batch. A rollback restores that earlier point. Finish any reads of temporary objects before rewinding. Here the exchange also requires clearing the discarded bytes. Keep the old cursor available until the wipe is complete. A mark equal to used is a successful empty rollback.

## Hints

1. The first discarded byte is exactly at mark.
2. Preserve bytes before mark and at or after the old cursor.

## Starter: guided

```diff
-    for (size_t i = mark; i < a->used; i++) a->base[i] = 0;
+    // Which byte is the first one to drop?
+    for (size_t i = mark + 1; i < a->used; i++) a->base[i] = 0;
```

## Starter: standard

```c
#include <stddef.h>

typedef struct {
    unsigned char *base;
    size_t capacity;
    size_t used;
} Arena;

int rewind_batch(Arena *a, size_t mark) {
    return 0;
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
unsigned char data[] = {1, 2, 3, 4, 5, 6};
Arena a = {data, 6, 5};
check("Restore mark", rewind_batch(&a, 2) && a.used == 2, "Reset to offset two.");
check("Wipe released bytes", data[0] == 1 && data[1] == 2 && !data[2] && !data[3] && !data[4] && data[5] == 6, "Wipe offsets two through four only.");
```

## Hidden checks

```c
unsigned char data[] = {6, 8, 9};
Arena a = {data, 3, 3};
check("No forward moves", !rewind_batch(&a, 4) && data[2] == 9 && a.used == 3, "Reject marks after the cursor.");
check("Current cursor", rewind_batch(&a, 3) && data[2] == 9 && a.used == 3, "Equal marks are valid.");
check("Full reset", rewind_batch(&a, 0) && !a.used && !data[0] && !data[1] && !data[2], "Clear every reservation.");
```

## Solution

```c
#include <stddef.h>

typedef struct {
    unsigned char *base;
    size_t capacity;
    size_t used;
} Arena;

int rewind_batch(Arena *a, size_t mark) {
    if (mark > a->used) return 0;
    for (size_t i = mark; i < a->used; i++) a->base[i] = 0;
    a->used = mark;
    return 1;
}
```

## Restored

One faulty batch disappears while the earlier reading remains intact.
