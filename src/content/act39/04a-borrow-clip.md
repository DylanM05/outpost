---
id: c-borrow-clip
kind: code
language: c
title: Borrow a playback window
system: Transfer cradle
symbol: equipment
scene: tests
skills: c-ownership
---

## Briefing

The operator wants to edit one stretch of tape without copying the recording. The tape owner stays in charge of storage.

## Objective

Keep `Tape`. Write `int *window(Tape tape, int start, int length)`. Return a borrowed pointer to the first requested element when the whole nonempty window fits. Return `NULL` for missing data, negative start, nonpositive length or an out-of-range window. Allocate and free nothing. The count is nonnegative.

## Concept

The expression `data + start` advances by that many elements, including their full size. It equals `&data[start]` for a valid index. Validate the range before computing the pointer. Test length against the remaining count to avoid overflowing an addition. The returned view expires when the owner releases or moves the array.

## Setup

```text
allocation-audit
```

## Hints

1. Check start before subtracting it from count.
2. A window may include the very last element.

## Starter: guided

```diff
-    if (length > tape.count - start) return NULL;
+    // Does the window end inside the tape when it fits exactly?
+    if (length >= tape.count - start) return NULL;
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;

int *window(Tape tape, int start, int length) {
    return NULL;
}
```

## Starter: challenge

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;
```

## Checks

```c
int samples[] = {1, 2, 3, 4};
Tape t = {samples, 4};
check("Middle", window(t, 1, 2) == samples + 1, "Borrow the second sample.");
check("Right edge", window(t, 2, 2) == samples + 2, "The final two samples fit.");
check("Too far", !window(t, 3, 2), "A partial window is invalid.");
```

## Hidden checks

```c
int v[] = {3, 5};
Tape t = {v, 2}, absent = {NULL, 4};
check("Invalid windows", !window(t, -1, 1) && !window(t, 1, 0) && !window(t, 1, -1) && !window(t, 1, 2147483647) && !window(absent, 0, 1), "Reject invalid bounds and null storage.");
int *p = window(t, 0, 1);
if (p == v) *p = 9;
check("Shared storage", v[0] == 9 && op_calls == 0 && op_invalid == 0, "Return a view into the original data.");
```

## Solution

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;

int *window(Tape tape, int start, int length) {
    if (!tape.data || start < 0 || start >= tape.count || length <= 0) return NULL;
    if (length > tape.count - start) return NULL;
    return tape.data + start;
}
```

## Restored

The operator can hear changes immediately in the original recording.
