---
id: c-object-destroy
kind: code
language: c
title: Release by object kind
system: Object press
symbol: equipment
scene: tests
skills: c-objects
---

## Briefing

The night operator clears old tickets. Some have a second allocation that the ordinary cleanup misses.

## Objective

Keep the supplied definitions. Write `void drop(Value *v)`. For a TEXT value release the owned text first. Release the Value itself for both kinds. Accept a null object or a null text field. Every non-null object and text field is separately heap allocated.

## Concept

The tag records which cleanup is required. A NUMBER stores an integer in the same space where TEXT stores a pointer. Reading that integer as an address would be invalid. Check the tag before inspecting a child. Free the parent last so the tag and child address stay available during cleanup.

## Setup

```text
allocation-audit
```

## Hints

1. Number objects need one release.
2. Which allocation does the text field identify?

## Starter: guided

```diff
-    if (v->kind == TEXT) free(v->as.text);
+    // Is the caption released along with the record?
+    if (v->kind == TEXT) free(NULL);
```

## Starter: standard

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;

void drop(Value *v) {
    if (!v) return;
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
Value *a = malloc(sizeof *a);
*a = (Value){NUMBER, {.number = 52}};
drop(a);
check("Plain number", !op_live && !op_invalid, "Release only the number record.");
Value *b = malloc(sizeof *b);
*b = (Value){TEXT, {.text = calloc(4, 1)}};
drop(b);
check("Caption storage", !op_live && !op_invalid, "Release both text and record.");
```

## Hidden checks

```c
drop(NULL);
Value *v = malloc(sizeof *v);
*v = (Value){TEXT, {.text = NULL}};
drop(v);
check("Missing caption", !op_live && !op_invalid, "A missing string is safe to release.");
```

## Solution

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;

void drop(Value *v) {
    if (!v) return;
    if (v->kind == TEXT) free(v->as.text);
    free(v);
}
```

## Restored

The night shift releases the storage behind each caption.
