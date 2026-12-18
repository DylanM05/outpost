---
id: c-checked-size
kind: code
language: c
title: Check the requested byte count
system: Archive builder
symbol: instrument
scene: tests
skills: c-heap
---

## Briefing

A damaged archive header claims to contain billions of samples. A wrapped byte calculation could produce a tiny buffer.

## Objective

Include `<stdint.h>` and `<stddef.h>`. Write `size_t bytes_for(size_t count, size_t width)`. Return the product when it fits in `size_t`. Return 0 for either zero input or a product larger than `SIZE_MAX`. Do not allocate storage.

## Concept

A `size_t` is an unsigned integer used to represent object sizes. Unsigned multiplication wraps when the mathematical answer is too large. For positive width, `SIZE_MAX / width` is the largest count that fits. Check this bound before multiplying and guard against division by zero. The exact maximum is representable.

## Setup

```text
allocation-audit
```

## Hints

1. Handle zero width before division.
2. Reject only counts strictly greater than the safe maximum.

## Starter: guided

```diff
-    if (!width || count > SIZE_MAX / width) return 0;
+    // Is the largest safe count still allowed?
+    if (!width || count >= SIZE_MAX / width) return 0;
```

## Starter: standard

```c
#include <stdint.h>
#include <stddef.h>

size_t bytes_for(size_t count, size_t width) {
    return 0;
}
```

## Starter: challenge

```c

```

## Checks

```c
expect_int("Four records", bytes_for(4, 12), 48);
check("Exact maximum", bytes_for(SIZE_MAX, 1) == SIZE_MAX, "One-byte records can reach SIZE_MAX.");
check("Overflow", bytes_for(SIZE_MAX, 2) == 0, "Check before multiplying.");
```

## Hidden checks

```c
check("Zero inputs", !bytes_for(0, 4) && !bytes_for(7, 0), "Never divide by zero.");
size_t n = SIZE_MAX / 5;
check("Five-byte boundary", bytes_for(n, 5) == n * 5 && !bytes_for(n + 1, 5), "Accept the last complete record size only.");
```

## Solution

```c
#include <stdint.h>
#include <stddef.h>

size_t bytes_for(size_t count, size_t width) {
    if (!width || count > SIZE_MAX / width) return 0;
    return count * width;
}
```

## Restored

The desk rejects the damaged length before requesting memory.
