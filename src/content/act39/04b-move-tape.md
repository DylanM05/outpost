---
id: c-move-tape
kind: code
language: c
title: Hand off the only owner
system: Transfer cradle
symbol: equipment
scene: tests
skills: c-ownership
---

## Briefing

An operator sends a recording to an empty archiving deck. The two decks must never both own the same block.

## Objective

Write `int handoff(Tape *dst, Tape *src)`. Transfer an occupied source to an empty destination by moving its fields and resetting the source to `{NULL, 0}`. Return 1 on success. Return 0 without changes for a null argument, the same deck, an empty source or an occupied destination. Empty decks have no data and count zero. Do not allocate, copy samples or free data.

## Concept

A plain struct assignment copies the pointer field. If two structs then claim responsibility for freeing that address, shutdown can release it twice. A move gives the pointer and count to the destination and immediately empties the source. Check every precondition first so failure leaves both decks usable.

Braces fill a struct when you declare it, as in `Tape spare = {0};`. To assign a whole struct later, put its type in parentheses before the braces: `spare = (Tape){NULL, 0};`. Setting the fields one at a time works too.

## Setup

```text
allocation-audit
```

## Hints

1. Copy the struct after validating both pointers.
2. Empty both fields of the old owner.

## Starter: guided

```diff
-    *src = (Tape){NULL, 0};
+    // Which field still points at the transferred recording?
+    src->count = 0;
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;

int handoff(Tape *dst, Tape *src) {
    return 0;
}
```

## Starter: challenge

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;
```

## Checks

```c
int *p = calloc(3, sizeof *p);
Tape a = {p, 3}, b = {0};
check("Same storage", handoff(&b, &a) == 1 && b.data == p && b.count == 3, "Give the destination the existing tape.");
check("Source is empty", !a.data && a.count == 0, "Clear both source fields.");
free(p);
```

## Hidden checks

```c
int *p = malloc(sizeof *p), *q = malloc(sizeof *q);
Tape a = {p, 1}, b = {q, 1}, c = {0};
int before = op_calls;
check("Reject occupied or missing decks", !handoff(&b, &a) && !handoff(&a, &a) && !handoff(NULL, &a) && !handoff(&c, NULL) && !handoff(&c, &c), "Reject each invalid move.");
check("No loss", a.data == p && b.data == q && a.count == 1 && b.count == 1 && op_live == 2, "Preserve both owners.");
check("One transfer", handoff(&c, &a) && !handoff(&a, &a) && c.data == p && op_calls == before && op_live == 2, "Move the allocation unchanged.");
free(p);
free(q);
```

## Solution

```c
#include <stdlib.h>

typedef struct { int *data; int count; } Tape;

int handoff(Tape *dst, Tape *src) {
    if (!dst || !src || dst == src || dst->data || !src->data) return 0;
    *dst = *src;
    *src = (Tape){NULL, 0};
    return 1;
}
```

## Restored

The recording reaches the archive and the capture deck is ready to reuse.
