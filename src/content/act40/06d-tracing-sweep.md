---
id: c-tracing-sweep
kind: code
language: c
title: Sweep the unmarked entries
system: Root scanner
symbol: controller
scene: tests
skills: c-tracing, c-ownership
---

## Briefing

The root scanner has finished. Reclaim dead objects and pack the survivors into the front of the pool for the next pass.

## Objective

Keep the supplied definitions. Write `int sweep(Pool *pool)`. The pool contains count distinct heap nodes followed by null slots. Free each unmarked node exactly once. Keep marked nodes in their original order, reset their marks to 0 and move their pointers to the front. Clear vacated slots, update count and return the number freed. The pool is valid and links from surviving nodes only point to survivors or NULL.

## Concept

Keep a read index and a write index. Each survivor goes to the write position, which never gets ahead of the read position. Move pointers rather than the objects so links stay valid. Only the pool owns these allocations. Following links while freeing could visit the same object twice. Clear stale slots without inspecting their old contents.

## Setup

```text
allocation-audit
```

## Hints

1. Keep the old count until every input has been visited.
2. Clear a survivor’s mark so it can be traced again.

## Starter: guided

```diff
-            p->marked = 0;
+            // Should a survivor enter the next scan with an old mark?
+            p->marked = 1;
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct Node {
    int id;
    int marked;
    struct Node *left, *right;
} Node;

typedef struct {
    Node *nodes[64];
    int count;
} Pool;

int sweep(Pool *pool) {
    return 0;
}
```

## Starter: challenge

```c
#include <stdlib.h>

typedef struct Node {
    int id;
    int marked;
    struct Node *left, *right;
} Node;

typedef struct {
    Node *nodes[64];
    int count;
} Pool;
```

## Checks

```c
Pool p = {.count = 4};
for (int i = 0; i < 4; i++) {
    p.nodes[i] = calloc(1, sizeof(Node));
    p.nodes[i]->id = i;
    p.nodes[i]->marked = i % 2;
}
int gone = sweep(&p);
int packed = op_live == 2 && p.count == 2 && !p.nodes[2] && !p.nodes[3] && p.nodes[0] && p.nodes[1] && p.nodes[0]->id == 1 && p.nodes[1]->id == 3;
check("Keep order", packed && gone == 2 && !op_invalid, "Keep nodes 1 and 3 and release the other two.");
check("Prepare next scan", packed && !p.nodes[0]->marked && !p.nodes[1]->marked, "Clear both marks.");
if (packed) { free(p.nodes[0]); free(p.nodes[1]); }
```

## Hidden checks

```c
Pool p = {0};
check("Empty pool", !sweep(&p) && !p.count, "An empty sweep frees zero.");
p.count = 2;
p.nodes[0] = calloc(1, sizeof(Node));
p.nodes[1] = calloc(1, sizeof(Node));
p.nodes[0]->left = p.nodes[1];
p.nodes[1]->right = p.nodes[0];
check("Dead cycle", sweep(&p) == 2 && !p.count && !p.nodes[0] && !p.nodes[1] && !op_live && !op_invalid, "Sweep each allocation once regardless of links.");
```

## Solution

```c
#include <stdlib.h>

typedef struct Node {
    int id;
    int marked;
    struct Node *left, *right;
} Node;

typedef struct {
    Node *nodes[64];
    int count;
} Pool;

int sweep(Pool *pool) {
    int kept = 0;
    int before = pool->count;
    for (int i = 0; i < before; i++) {
        Node *p = pool->nodes[i];
        if (p->marked) {
            p->marked = 0;
            pool->nodes[kept++] = p;
        } else {
            free(p);
        }
    }
    for (int i = kept; i < before; i++) pool->nodes[i] = NULL;
    pool->count = kept;
    return before - kept;
}
```

## Restored

The pool holds just the living recordings and every mark is ready for a fresh scan.
