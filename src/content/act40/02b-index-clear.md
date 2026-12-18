---
id: c-index-clear
kind: code
language: c
title: Clear a drawer without erasing tickets
system: Index drawers
symbol: instrument
scene: tests
skills: c-objects, c-ownership
---

## Briefing

The last implementation deleted every ticket when the operator closed a drawer. Other drawers still need to display those tickets.

## Objective

Keep the supplied definitions. Write `void clear_index(Index *index)`. Release the owned pointer array and reset both fields. Preserve all borrowed targets, including repeated entries. A null argument or an empty index is safe. The caller owns the Index record itself.

## Concept

Ownership belongs to a particular relationship. An index owns its pointer array but borrows each target. Deleting the array ends that borrow. The main store remains responsible for deleting the targets. After release, write an empty record back to the caller so another close is harmless.

## Setup

```text
allocation-audit
```

## Hints

1. There is only one allocation to release here.
2. Keep the record and reset its size along with the pointer.

## Starter: guided

```diff
-    *index = (Index){0};
+    // Does the drawer still report entries?
+    index->items = NULL;
```

## Starter: standard

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;

typedef struct {
    Value **items;
    int count;
} Index;

void clear_index(Index *index) {
    if (!index) return;
}
```

## Starter: challenge

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;

typedef struct {
    Value **items;
    int count;
} Index;
```

## Checks

```c
Value *v = calloc(1, sizeof *v);
Index x = {calloc(2, sizeof(Value *)), 2};
x.items[0] = x.items[1] = v;
clear_index(&x);
check("Preserve ticket", op_size(v) >= sizeof *v && op_live == 1 && !op_invalid, "Release only the pointer array.");
check("Empty drawer", !x.items && !x.count, "Reset both fields.");
free(v);
```

## Hidden checks

```c
Index x = {0};
clear_index(NULL);
clear_index(&x);
clear_index(&x);
check("Repeated close", !x.items && !x.count && !op_live && !op_invalid, "An empty index can be closed again.");
```

## Solution

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;

typedef struct {
    Value **items;
    int count;
} Index;

void clear_index(Index *index) {
    if (!index) return;
    free(index->items);
    *index = (Index){0};
}
```

## Restored

The original tickets remain available when a drawer closes.
