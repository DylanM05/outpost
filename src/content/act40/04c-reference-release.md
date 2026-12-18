---
id: c-reference-release
kind: code
language: c
title: Release the last claim
system: Share counter
symbol: instrument
scene: tests
skills: c-references
---

## Briefing

A closing desk gives up one claim. The remaining desk must still be able to play the recording.

## Objective

Keep the supplied definitions. Write `void release_one(Clip *p)`. These standalone heap clips have no next link. Ignore NULL. Reduce the positive owner count by one and free the clip exactly when no owners remain. Never access a freed clip.

## Concept

Use a test on the updated count. If it is still positive, the object belongs to another owner. At zero you can release its storage. After the release the pointer no longer identifies a usable object. In particular, do all reads needed for the decision before calling free.

## Setup

```text
allocation-audit
```

## Hints

1. A clip with two owners survives one release.
2. A clip with just one owner should disappear.

## Starter: guided

```diff
-    if (!p->refs) free(p);
+    // Which block is no longer owned?
+    if (!p->refs) free(NULL);
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;

void release_one(Clip *p) {
    if (!p) return;
}
```

## Starter: challenge

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;
```

## Checks

```c
Clip *p = malloc(sizeof *p);
*p = (Clip){2, 8, NULL};
release_one(p);
int live = op_live == 1 && p->refs == 1 && p->id == 8;
check("Shared clip survives", live, "Keep it with one claim.");
if (live) release_one(p);
check("Last release", !op_live && !op_invalid, "Return storage when the count reaches zero.");
```

## Hidden checks

```c
release_one(NULL);
Clip *p = malloc(sizeof *p);
*p = (Clip){1, 4, NULL};
release_one(p);
check("Sole owner", !op_live && !op_invalid, "One release is enough for an unshared clip.");
```

## Solution

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;

void release_one(Clip *p) {
    if (!p) return;
    p->refs--;
    if (!p->refs) free(p);
}
```

## Restored

The last listener closes the recording and its memory returns to the pool.
