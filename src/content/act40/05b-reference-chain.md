---
id: c-reference-chain
kind: code
language: c
title: Release a chain of clips
system: Link repair
symbol: equipment
scene: tests
skills: c-references, c-ownership
---

## Briefing

Each recording holds one claim on the next clip in its playlist. A second playlist can share the same ending.

## Objective

Keep the supplied definitions. Write `void release_chain(Clip *p)`. Drop one reference to p. If that count reaches zero, free the clip and drop its claim on the next clip. Continue until a shared clip survives or the chain ends. Accept NULL. Inputs are acyclic with positive counts.

## Concept

The link belongs to the object that contains it. When that object survives, its claim on its successor survives too. When the object dies, save the next pointer before freeing it. A loop can follow the pending releases without creating one stack frame per link.

## Setup

```text
allocation-audit
```

## Hints

1. Return immediately if decrementing leaves a positive count.
2. Only a destroyed clip gives up its link.

## Starter: guided

```diff
-        p = next;
+        // Who releases the deleted clip’s claim on its successor?
+        p = NULL;
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;

void release_chain(Clip *p) {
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
Clip *tail = malloc(sizeof *tail), *head = malloc(sizeof *head);
*tail = (Clip){2, 3, NULL};
*head = (Clip){1, 8, tail};
release_chain(head);
check("Remove the head", op_live == 1 && !op_invalid, "Reclaim only the unshared prefix.");
check("Drop one tail claim", op_live == 1 && tail->refs == 1 && tail->id == 3, "A surviving tail loses the deleted link.");
if (op_live == 1) free(tail);
```

## Hidden checks

```c
Clip *chain = NULL;
for (int i = 0; i < 6; i++) {
    Clip *p = malloc(sizeof *p);
    *p = (Clip){1, i, chain};
    chain = p;
}
release_chain(NULL);
release_chain(chain);
check("Whole chain", !op_live && !op_invalid, "Reclaim every unshared clip.");
Clip *last = malloc(sizeof *last), *first = malloc(sizeof *first);
*last = (Clip){1, 5, NULL};
*first = (Clip){3, 6, last};
release_chain(first);
check("Shared head", op_live == 2 && first->refs == 2 && last->refs == 1, "A surviving clip keeps its link.");
if (op_live == 2) { free(first); free(last); }
```

## Solution

```c
#include <stdlib.h>

typedef struct Clip {
    unsigned refs;
    int id;
    struct Clip *next;
} Clip;

void release_chain(Clip *p) {
    while (p) {
        if (--p->refs) return;
        Clip *next = p->next;
        free(p);
        p = next;
    }
}
```

## Restored

The last private clip disappears. The shared ending still plays on the other desk.
