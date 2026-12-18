---
id: c-index-items
kind: code
language: c
title: Make a borrowed index
system: Index drawers
symbol: instrument
scene: tests
skills: c-objects
---

## Briefing

Several drawers display the same tickets. Each drawer needs a private list of pointers while the tickets stay in the main store.

## Objective

Keep the supplied definitions. Write `Index index_of(Value *const src[], int count)`. For 1 to 64 entries, allocate a new pointer array, copy the pointers in order and set the count. Preserve duplicates and NULL entries. For zero count or allocation failure return `{NULL, 0}`. The index owns only its array.

## Concept

An array of pointers stores addresses. Copying one of these addresses does not copy or transfer ownership of its target. In `Value **items`, the expression `*items` has type `Value *`. That is the size each slot needs. A separate array lets the caller reorder its list without changing the index.

## Setup

```text
allocation-audit
```

## Hints

1. Allocate count slots of pointer size.
2. Repeated pointers describe repeated entries and belong in the result.

## Starter: guided

```diff
-    for (int i = 0; i < count; i++) out.items[i] = src[i];
+    // Where does the first ticket belong?
+    for (int i = 1; i < count; i++) out.items[i] = src[i];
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

Index index_of(Value *const src[], int count) {
    return (Index){0};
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
Value a = {NUMBER, {.number = 6}}, b = {NUMBER, {.number = 9}};
Value *list[] = {&a, NULL, &b, &a};
Index x = index_of(list, 4);
list[0] = NULL;
int room = op_size(x.items) >= sizeof list;
check("One array", room && x.count == 4 && op_live == 1, "Allocate a list for four pointers.");
check("Borrowed entries", room && x.items[0] == &a && !x.items[1] && x.items[2] == &b && x.items[3] == &a, "Preserve each original pointer.");
free(x.items);
```

## Hidden checks

```c
Index empty = index_of(NULL, 0);
Value v = {0}, *src[] = {&v};
op_fail_after = 0;
Index failed = index_of(src, 1);
check("Empty and failed", !empty.items && !empty.count && !failed.items && !failed.count && !op_live, "Return an empty index when storage is unavailable.");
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

Index index_of(Value *const src[], int count) {
    Index out = {0};
    if (!count) return out;
    out.items = calloc(count, sizeof *out.items);
    if (!out.items) return out;
    for (int i = 0; i < count; i++) out.items[i] = src[i];
    out.count = count;
    return out;
}
```

## Restored

The operator can shuffle one drawer without disturbing another.
