---
id: c-reference-retain
kind: code
language: c
title: Share a live recording
system: Share counter
symbol: instrument
scene: tests
skills: c-references
---

## Briefing

A second desk needs its own ownership claim on a live clip. The storage will stay shared.

## Objective

Keep the supplied definitions. Write `Clip *retain(Clip *p)`. Return NULL for a missing clip. For a live clip increase refs by one and return the same pointer. Keep the id and next link intact. Counts are between 1 and 1000 before the call.

## Concept

Returning the same address is intentional. The counter belongs to the shared object, so changing the field through one pointer updates the value seen through every other pointer. A retained reference comes with an obligation to release it once.

## Setup

```text
allocation-audit
```

## Hints

1. Test the pointer before reading its fields.
2. The counter may already include several owners.

## Starter: guided

```diff
-    if (p) p->refs++;
+    // How do you add one more claim when there are already two owners?
+    if (p) p->refs = 2;
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;

Clip *retain(Clip *p) {
    return p;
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
Clip a = {1, 7, NULL};
check("Second owner", retain(&a) == &a && a.refs == 2, "Share the original clip.");
check("Third owner", retain(&a) == &a && a.refs == 3, "Increment the existing count.");
```

## Hidden checks

```c
Clip tail = {1, 2, NULL}, head = {8, 6, &tail};
check("Missing", retain(NULL) == NULL, "Handle a missing clip.");
check("Keep links", retain(&head) == &head && head.refs == 9 && head.next == &tail && head.id == 6 && tail.refs == 1 && !op_calls, "Only claim the selected clip.");
```

## Solution

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;

Clip *retain(Clip *p) {
    if (p) p->refs++;
    return p;
}
```

## Restored

Both desks can hold a clip without duplicating its samples.
