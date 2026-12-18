---
id: c-reference-swap
kind: code
language: c
title: Replace an owned clip
system: Link repair
symbol: equipment
scene: tests
skills: c-references
---

## Briefing

An operator selects another clip. Sometimes a double click selects the very same clip again.

## Objective

Keep the supplied definitions. Write `void select_clip(Clip **slot, Clip *next)` for standalone heap clips with no links. A slot owns one reference to its current clip. A non-null next is borrowed and must gain a claim before installation. Release the previous claim, freeing the old clip at zero. A null next clears the slot. Ignore a missing slot and leave self-assignment unchanged. Counts are small.

## Concept

Releasing the old claim before securing the new one can destroy the object you are about to select when both pointers match. Handle equality early or acquire the new reference first. Remember that assigning a pointer does not perform either operation for you.

## Setup

```text
allocation-audit
```

## Hints

1. Keep a local pointer to the old selection.
2. Writing to the slot changes who it points to. Adjust both counts explicitly.

## Starter: guided

```diff
-    if (next) next->refs++;
+    // Does the installed clip gain an owner?
+    if (next) next->refs += 0;
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;

void select_clip(Clip **slot, Clip *next) {
    if (!slot) return;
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
Clip *old = malloc(sizeof *old), *fresh = malloc(sizeof *fresh);
*old = (Clip){1, 3, NULL};
*fresh = (Clip){1, 4, NULL};
Clip *slot = old;
select_clip(&slot, fresh);
check("Replace and release", op_live == 1 && slot == fresh && !op_invalid, "Drop the last old claim and change the slot.");
check("Claim the selection", op_size(fresh) == sizeof *fresh && fresh->refs == 2, "Its original owner still exists.");
free(fresh);
```

## Hidden checks

```c
Clip *a = malloc(sizeof *a);
*a = (Clip){2, 1, NULL};
Clip *slot = a;
select_clip(&slot, a);
check("Same selection", op_live == 1 && slot == a && a->refs == 2, "Self-assignment leaves the count intact.");
select_clip(NULL, a);
select_clip(&slot, NULL);
check("Clear one of two", op_live == 1 && !slot && a->refs == 1, "A shared clip must survive.");
free(a);
```

## Solution

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;

void select_clip(Clip **slot, Clip *next) {
    if (!slot || *slot == next) return;
    Clip *old = *slot;
    if (next) next->refs++;
    *slot = next;
    if (old && --old->refs == 0) free(old);
}
```

## Restored

A double click leaves exactly one claim in the selection slot.
