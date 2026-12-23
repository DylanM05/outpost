---
id: c-arena-align
kind: code
language: c
title: Align an instrument record
system: Scratch arena
symbol: controller
scene: tests
skills: c-arenas
---

## Briefing

An instrument record must begin at an offset divisible by its alignment. A caption may have left the scratch cursor on an odd byte.

## Objective

Keep the supplied definitions. Write `unsigned char *aligned_take(Arena *a, size_t n, size_t align)`. Assume a valid arena whose base already meets the requested alignment. Start at the first offset at or above used divisible by align. Charge both padding and n bytes to used. Reject zero size, zero alignment or insufficient space with NULL and no change. Alignments are at most 16.

## Concept

The remainder `used % align` gives the distance past the last boundary. If the remainder is zero, no padding is needed. Otherwise subtract it from the alignment. First check whether the padding fits. Then check the requested bytes against what remains. Keeping these checks separate avoids an unsigned wrap.

## Setup

```text
allocation-audit
```

## Hints

1. At offset 5, an alignment of 4 needs three bytes of padding.
2. An offset of 8 already meets alignment 4.

## Starter: guided

```diff
-    size_t pad = rem ? align - rem : 0;
+    // How much padding does an aligned cursor need?
+    size_t pad = align - rem;
```

## Starter: standard

```c
#include <stddef.h>

typedef struct {
    unsigned char *base;
    size_t capacity;
    size_t used;
} Arena;

unsigned char *aligned_take(Arena *a, size_t n, size_t align) {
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
_Alignas(16) unsigned char data[24];
Arena a = {data, 24, 5}, b = {data, 24, 8};
check("Skip three bytes", aligned_take(&a, 4, 4) == data + 8 && a.used == 12, "Advance by padding and payload.");
check("Already aligned", aligned_take(&b, 3, 4) == data + 8 && b.used == 11, "Do not waste another boundary.");
```

## Hidden checks

```c
_Alignas(16) unsigned char data[16];
Arena a = {data, 12, 9};
check("No room for padding", !aligned_take(&a, 1, 8) && a.used == 9, "Keep the cursor on failure.");
check("Padding uses up the space", !aligned_take(&a, 3, 2) && a.used == 9, "One byte of padding leaves room for only two more.");
check("Invalid requests", !aligned_take(&a, 0, 1) && !aligned_take(&a, 2, 0) && !aligned_take(&a, (size_t)-1, 2) && a.used == 9, "Check before rounding or adding.");
check("Exact fit", aligned_take(&a, 2, 2) == data + 10 && a.used == 12 && !op_calls, "Allow a tight fit.");
```

## Solution

```c
#include <stddef.h>

typedef struct {
    unsigned char *base;
    size_t capacity;
    size_t used;
} Arena;

unsigned char *aligned_take(Arena *a, size_t n, size_t align) {
    if (!n || !align) return NULL;
    size_t rem = a->used % align;
    size_t pad = rem ? align - rem : 0;
    size_t spare = a->capacity - a->used;
    if (pad > spare || n > spare - pad) return NULL;
    unsigned char *result = a->base + a->used + pad;
    a->used += pad + n;
    return result;
}
```

## Restored

Instrument records begin at valid boundaries even after odd-sized captions.
