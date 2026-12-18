---
id: c-clone-tape
kind: code
language: c
title: Copy the archive by value
system: Transfer cradle
symbol: equipment
scene: tests
skills: c-ownership
---

## Briefing

Moving the tape disconnects the source. The safety team needs a separate copy they can edit without changing what the driver hears.

## Objective

Write `Tape duplicate(Tape src)`. Return an independently owned copy of the array with the same count and contents. For empty input or allocation failure return `{NULL, 0}`. Source tapes have 0 to 1000 samples. Never change or release the source.

## Concept

Copying a pointer creates a second route to the same storage. To duplicate a tape, allocate a separate block, then copy each integer into it. Set the count after the new block exists. An empty record is a convenient starting state because you can return it on either failure path.

## Setup

```text
allocation-audit
```

## Hints

1. Use the source count to size the new array.
2. Copy all samples in the same order, including the last one.

## Starter: guided

```diff
-    for (int i = 0; i < src.count; i++) copy.data[i] = src.data[i];
+    // Which element never reaches the archive?
+    for (int i = 0; i + 1 < src.count; i++) copy.data[i] = src.data[i];
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;

Tape duplicate(Tape src) {
    Tape copy = {0};
    return copy;
}
```

## Starter: challenge

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;
```

## Checks

```c
int v[] = {4, -2, 7};
Tape a = {v, 3}, b = duplicate(a);
int room = op_size(b.data) >= sizeof v;
check("Independent block", room && b.count == 3 && b.data != v, "Allocate space for all three samples.");
check("Same values", room && b.data[0] == 4 && b.data[1] == -2 && b.data[2] == 7, "Copy the full sequence.");
if (room) b.data[0] = 88;
check("Original safe", v[0] == 4 && v[1] == -2 && v[2] == 7, "Do not edit the source.");
free(b.data);
```

## Hidden checks

```c
Tape empty = {0}, a = duplicate(empty);
check("Empty source", !a.count && !a.data, "Keep an empty tape empty.");
int v[] = {27};
Tape t = {v, 1};
op_fail_after = 0;
Tape b = duplicate(t);
check("Failed copy", !b.count && !b.data && v[0] == 27 && !op_live && !op_invalid, "Return an empty record on failure.");
```

## Solution

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;

Tape duplicate(Tape src) {
    Tape copy = {0};
    if (!src.count) return copy;
    copy.data = calloc(src.count, sizeof *copy.data);
    if (!copy.data) return copy;
    for (int i = 0; i < src.count; i++) copy.data[i] = src.data[i];
    copy.count = src.count;
    return copy;
}
```

## Restored

The safety team edits its own copy while the driver plays the original.
