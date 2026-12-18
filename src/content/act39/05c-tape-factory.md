---
id: c-tape-factory
kind: code
language: c
title: Roll back a partial recording
system: Archive builder
symbol: instrument
scene: tests
skills: c-ownership
---

## Briefing

A new tape needs a record and a separate array. The archive has enough space for the record, but it may refuse the second request.

## Objective

Keep `Tape`. Write `Tape *create_tape(int count)` for 1 to 1000 samples. Allocate a record, then allocate its zeroed sample array. Set the count and return the record. On either allocation failure return NULL and release anything acquired by this call. The caller owns both blocks on success.

## Concept

Construct a resource one step at a time. After the first successful allocation, you own one block. After the second, you own two. An early return at either step needs to account for exactly what you already own. When dismantling a completed record, free the children before releasing the record that holds their addresses.

## Setup

```text
allocation-audit
```

## Hints

1. Check the record pointer before writing through it.
2. When the second allocation fails, the first one still needs an owner.

## Starter: guided

```diff
-        free(t);
+        // Which request already succeeded?
+        free(t->data);
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;

Tape *create_tape(int count) {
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
Tape *t = create_tape(3);
int record = op_size(t) >= sizeof *t;
check("Both blocks", record && t->count == 3 && op_size(t->data) >= 3 * sizeof(int) && !t->data[0] && !t->data[2] && op_live == 2, "Allocate a record and three zeroed samples.");
if (record) free(t->data);
free(t);
op_fail_after = 1;
Tape *failed = create_tape(2);
op_fail_after = -1;
check("Second request denied", !failed && !op_live && !op_invalid, "Release the record when the sample allocation fails.");
```

## Hidden checks

```c
op_fail_after = 0;
Tape *missing = create_tape(1);
op_fail_after = -1;
check("First request denied", !missing && !op_live && !op_invalid, "Stop before accessing the missing record.");
Tape *p = create_tape(10);
int ok = op_size(p) >= sizeof *p;
check("Larger tape", ok && p->count == 10 && op_size(p->data) >= 10 * sizeof(int) && p->data[9] == 0, "Size the array to match the count.");
if (ok) free(p->data);
free(p);
```

## Solution

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;

Tape *create_tape(int count) {
    Tape *t = malloc(sizeof *t);
    if (!t) return NULL;
    t->data = calloc(count, sizeof *t->data);
    if (!t->data) {
        free(t);
        return NULL;
    }
    t->count = count;
    return t;
}
```

## Restored

An interrupted recording leaves enough memory for the next attempt.
