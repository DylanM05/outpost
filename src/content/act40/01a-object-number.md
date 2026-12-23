---
id: c-object-number
kind: code
language: c
title: Box a numbered ticket
system: Object press
symbol: equipment
scene: tests
skills: c-objects
---

## Briefing

The exchange receives numbers and text on the same wire. Store each ticket as a typed object so the next desk knows how to read it.

## Objective

Keep the supplied definitions. Write `Value *make_number(int n)`. Allocate one Value on the heap. Set its tag to NUMBER and store n in the numeric field. Return NULL if allocation fails. The caller owns the result.

## Concept

A runtime value groups a tag with the data the tag describes. Here the union can hold a number or a pointer to a string. The tag tells callers which member to use. A constructor should publish the pointer only after the tag and payload agree. An integer fits directly inside this object.

## Setup

```text
allocation-audit
```

## Hints

1. Allocate space for the full Value, including the tag.
2. Store the input even when it is negative.

## Starter: guided

```diff
-    v->as.number = n;
+    // Which ticket arrived on the wire?
+    v->as.number = 0;
```

## Starter: standard

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;

Value *make_number(int n) {
    return NULL;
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
```

## Checks

```c
Value *v = make_number(72);
int typed = op_size(v) >= sizeof *v && v->kind == NUMBER;
check("Number tag", typed, "Allocate a Value and set its kind.");
check("Ticket 72", typed && v->as.number == 72, "Keep the number passed in.");
free(v);
```

## Hidden checks

```c
Value *used = malloc(sizeof *used);
memset(used, 255, sizeof *used);
free(used);
Value *t = make_number(3);
check("Tag on reused memory", op_size(t) >= sizeof *t && t->kind == NUMBER && t->as.number == 3, "malloc does not clear memory. Set the tag yourself.");
free(t);
Value *a = make_number(-5), *b = make_number(0);
check("Independent tickets", op_live == 2 && op_size(a) >= sizeof *a && op_size(b) >= sizeof *b && a != b && a->kind == NUMBER && b->kind == NUMBER && a->as.number == -5 && b->as.number == 0, "Create one object per ticket.");
if (a != b) free(b);
free(a);
op_fail_after = 0;
check("Failed construction", !make_number(12) && !op_live && !op_invalid, "Return NULL on failure.");
```

## Solution

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;

Value *make_number(int n) {
    Value *v = malloc(sizeof *v);
    if (!v) return NULL;
    v->kind = NUMBER;
    v->as.number = n;
    return v;
}
```

## Restored

The number desk can identify every boxed ticket by its tag.
