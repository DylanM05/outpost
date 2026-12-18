---
id: c-black-box
kind: code
language: c
title: Recover the last recording
system: Black box recovery
symbol: controller
scene: tests
skills: c-heap, c-ownership, c-arrays
assessment: true
---

## Briefing

The train’s black box is still transmitting. The playback desk needs a growing buffer that can survive a temporary memory shortage. A second team will retry exactly the sample that failed.

## Objective

Keep the provided `Archive`. It begins as `{NULL, 0, 0}`. Implement two operations.

1. `int append(Archive *a, int sample)` adds a sample at the end and returns 1. Allocate room for two integers on the first append. Double capacity whenever a full buffer grows. While space remains, use the existing block without allocating. Preserve sample order, including duplicates. Return 0 on a null archive or allocation failure. After a failure the original pointer, readings, count and capacity must still be usable.
2. `void discard(Archive *a)` releases the archive data and resets every field to the empty state. Accept a null pointer or an already empty archive.

Inputs are valid archives with counts and capacities between 0 and 1000. The caller owns the Archive itself. Do not release it. A failed append may be retried immediately.

## Concept

Keep the logical count separate from the storage capacity. First make sure there is room for the next sample, then write it and commit the new count. A failed growth attempt must leave all published state unchanged. Each archive controls its own allocation.

## Setup

```text
allocation-audit
```

## Hints

1. An empty archive needs a starting capacity before doubling can work.
2. Use the old count as the next insertion index.
3. Reset the pointer and both numbers when you discard the buffer.

## Starter

```c
#include <stdlib.h>

typedef struct {
    int *data;
    int count;
    int capacity;
} Archive;

int append(Archive *a, int sample) {
    return 0;
}

void discard(Archive *a) {
}
```

## Checks

```c
Archive a = {0};
int first = append(&a, 14);
check("Start with two slots", first && a.count == 1 && a.capacity == 2 && op_size(a.data) >= 2 * sizeof(int) && a.data[0] == 14, "Allocate two integers and store 14 at index zero.");
int calls = op_calls;
int second = append(&a, -7);
check("Use the spare slot", second && a.count == 2 && a.capacity == 2 && op_calls == calls && op_size(a.data) >= 2 * sizeof(int) && a.data[1] == -7, "No new allocation is needed for the second sample.");
int *original = a.data;
op_fail_after = 0;
int failed = append(&a, 99);
op_fail_after = -1;
check("Preserve the last good recording", !failed && a.data == original && a.count == 2 && a.capacity == 2 && op_size(a.data) >= 2 * sizeof(int) && a.data[0] == 14 && a.data[1] == -7, "A failed growth must leave the previous buffer intact.");
int retry = append(&a, 99);
check("Retry after memory returns", retry && a.count == 3 && a.capacity == 4 && op_size(a.data) >= 4 * sizeof(int) && a.data[0] == 14 && a.data[1] == -7 && a.data[2] == 99, "Double the capacity and append 99 exactly once.");
discard(&a);
check("Release and reset", !a.data && !a.count && !a.capacity && !op_live && !op_invalid, "Free the data block and clear all fields.");
```

## Hidden checks

```c
Archive a = {0}, b = {0};
discard(NULL);
discard(&a);
check("Null input", !append(NULL, 1), "Reject a missing archive.");
op_fail_after = 0;
int first = append(&a, 6);
op_fail_after = -1;
check("Failed initial allocation", first == 0 && !a.data && !a.count && !a.capacity && !op_live, "The archive must stay empty.");
int ok = append(&b, 55) == 1;
for (int i = 0; i < 9; i++) ok = ok && append(&a, i / 2) == 1;
ok = ok && a.capacity == 16 && a.count == 9 && op_size(a.data) >= 16 * sizeof(int);
for (int i = 0; ok && i < 9; i++) ok = a.data[i] == i / 2;
check("Multiple growths", ok && op_live == 2, "Keep duplicates, preserve order and double only when full.");
discard(&a);
discard(&a);
check("Separate archives", op_live == 1 && op_size(b.data) >= sizeof(int) && b.data[0] == 55 && b.count == 1, "Reset only the requested archive.");
discard(&b);
check("Reuse", append(&a, 9) == 1 && a.capacity == 2 && a.count == 1 && op_size(a.data) >= sizeof(int) && a.data[0] == 9, "Begin a fresh recording.");
discard(&a);
check("No leaked blocks", !op_live && !op_invalid, "Free exactly what each archive owns.");
```

## Solution

```c
#include <stdlib.h>

typedef struct {
    int *data;
    int count;
    int capacity;
} Archive;

int append(Archive *a, int sample) {
    if (!a) return 0;
    if (a->count == a->capacity) {
        int capacity = a->capacity ? a->capacity * 2 : 2;
        int *next = realloc(a->data, capacity * sizeof *next);
        if (!next) return 0;
        a->data = next;
        a->capacity = capacity;
    }
    a->data[a->count] = sample;
    a->count++;
    return 1;
}

void discard(Archive *a) {
    if (!a) return;
    free(a->data);
    *a = (Archive){0};
}
```

## Restored

The final wheel sensor reading lands in order after a retry. The crew exports the black box log and reclaims its storage.
