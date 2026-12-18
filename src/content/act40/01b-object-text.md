---
id: c-object-text
kind: code
language: c
title: Own a copy of the caption
system: Object press
symbol: equipment
scene: tests
skills: c-objects, c-ownership
---

## Briefing

A microphone reuses the same caption buffer for each message. Stored captions need their own bytes.

## Objective

Keep the supplied definitions. Write `Value *make_text(const char *s)` for a non-null terminated string of at most 80 characters. Allocate a TEXT object and an independent copy of the string, including its terminator. Return NULL and release any partial work on failure. The caller owns both blocks.

## Concept

A text object has two lifetimes to manage. Its Value owns a pointer and a second block holds the characters. `strlen` excludes the terminating byte. Copying `strlen(s) + 1` bytes with `memcpy` includes it. Even an empty string needs one byte. An allocation can fail after the record is already live.

## Setup

```text
allocation-audit
```

## Hints

1. Build the record first and reserve space for the final zero.
2. If the string allocation fails, release the record before returning.

## Starter: guided

```diff
-        free(v);
+        // What did the first successful allocation create?
+        free(NULL);
```

## Starter: standard

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;
#include <string.h>

Value *make_text(const char *s) {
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
#include <string.h>
```

## Checks

```c
char input[] = "WEST";
Value *v = make_text(input);
input[0] = 'X';
int good = op_size(v) >= sizeof *v && v->kind == TEXT && op_size(v->as.text) >= 5;
check("Independent caption", good && !memcmp(v->as.text, "WEST", 5), "Keep the original text after the input changes.");
if (good) free(v->as.text);
free(v);
op_fail_after = 1;
Value *failed = make_text("Y");
op_fail_after = -1;
check("Rollback", !failed && !op_live && !op_invalid, "Release the record if the string cannot be allocated.");
```

## Hidden checks

```c
op_fail_after = 0;
check("No record", !make_text("A") && !op_live, "Handle the first failure too.");
op_fail_after = -1;
Value *v = make_text("");
int ok = op_size(v) >= sizeof *v && v->kind == TEXT && op_size(v->as.text) >= 1;
check("Empty caption", ok && !v->as.text[0], "Store a terminator even for empty text.");
if (ok) free(v->as.text);
free(v);
```

## Solution

```c
#include <stdlib.h>

typedef enum { NUMBER, TEXT } Kind;
typedef struct {
    Kind kind;
    union { int number; char *text; } as;
} Value;
#include <string.h>

Value *make_text(const char *s) {
    Value *v = malloc(sizeof *v);
    if (!v) return NULL;
    size_t bytes = strlen(s) + 1;
    v->kind = TEXT;
    v->as.text = malloc(bytes);
    if (!v->as.text) {
        free(v);
        return NULL;
    }
    memcpy(v->as.text, s, bytes);
    return v;
}
```

## Restored

Yesterday’s captions survive the next transmission.
