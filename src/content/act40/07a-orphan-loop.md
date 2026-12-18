---
id: c-orphan-loop
kind: code
language: c
title: Collect the orphan loop
system: Exchange reclamation
symbol: controller
scene: tests
skills: c-tracing, c-ownership, c-records
assessment: true
---

## Briefing

The exchange has room for one more live broadcast if you can recover every abandoned recording. Several playlists share clips. Others loop back on themselves. Your collector will run again when the desks close.

## Objective

Keep the supplied definitions. Write `int collect(Pool *pool, Node *roots[], int n)`. You may add helper functions.

1. Follow both links from every non-null root, including links in cycles. A node is live only if some root reaches it. Ignore any stale marks left from earlier diagnostics.
2. Free each unreachable node exactly once. Preserve the identities, ids, outgoing links and original pool order of the survivors. Pack their pointers into the front of the pool, clear every vacated slot to NULL, reset survivor marks to zero and update count.
3. Return the number of nodes freed. The operation must work again when the set of roots changes.

The valid pool holds up to 64 distinct heap nodes followed by null slots. Every non-null root and link points into that pool. Roots may repeat. When n is zero the roots pointer can be NULL. The pool and root array belong to the caller. Leave the root array alone and allocate no extra heap storage.

## Concept

A complete pass separates reachability from reclamation. A stale mark is unsafe evidence of a current root. Start with a clean set of marks, establish the live set while all links are still valid, then sweep the owning pool. Only the pool enumerates allocations exactly once. A survivor can become garbage on the next pass.

## Setup

```text
allocation-audit
```

## Hints

1. Clear the marks before tracing and mark a node before following either link.
2. Walk the root list before releasing any node.
3. When packing survivors, keep the old count until you have cleared every vacated slot.

## Starter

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

int collect(Pool *pool, Node *roots[], int n) {
    return 0;
}
```

## Checks

```c
Pool p = {.count = 5};
for (int i = 0; i < 5; i++) {
    p.nodes[i] = calloc(1, sizeof(Node));
    p.nodes[i]->id = 10 + i;
}
Node *a = p.nodes[0], *b = p.nodes[2], *c = p.nodes[4];
a->left = b;
b->right = a;
a->right = c;
p.nodes[1]->right = p.nodes[3];
p.nodes[3]->left = p.nodes[1];
Node *roots[] = {a, NULL, a};
int removed = collect(&p, roots, 3);
int packed = p.count == 3 && op_live == 3 && p.nodes[0] == a && p.nodes[1] == b && p.nodes[2] == c && !p.nodes[3] && !p.nodes[4];
check("Collect the abandoned loop", removed == 2 && op_live == 3 && !op_invalid, "The two unreachable nodes point to each other.");
check("Stable order", packed, "Keep 10, 12 and 14 in order. Clear the last two slots.");
check("Preserve the live graph", packed && a->id == 10 && b->id == 12 && c->id == 14 && a->left == b && b->right == a && a->right == c && roots[0] == a && roots[2] == a, "Retain identities and both outgoing links.");
check("Reset survivor marks", packed && !a->marked && !b->marked && !c->marked, "Every survivor should finish unmarked.");
int closed = packed ? collect(&p, NULL, 0) : -1;
check("Close every desk", closed == 3 && !p.count && !op_live && !op_invalid, "The last three clips are now unreachable.");
```

## Hidden checks

```c
Pool p = {.count = 6};
for (int i = 0; i < p.count; i++) {
    p.nodes[i] = calloc(1, sizeof(Node));
    p.nodes[i]->marked = 1;
}
Node *a = p.nodes[0], *b = p.nodes[2], *shared = p.nodes[5];
a->left = shared;
b->right = shared;
shared->left = shared;
p.nodes[1]->left = a;
Node *roots[] = {NULL, b, a};
int calls = op_calls;
int gone = collect(&p, roots, 3);
int live = gone == 3 && p.count == 3 && op_live == 3 && p.nodes[0] == a && p.nodes[1] == b && p.nodes[2] == shared;
check("Stale marks and shared descendants", live && roots[1] == b && roots[2] == a && !p.nodes[3] && !p.nodes[4] && !p.nodes[5], "Trace only from current roots, including the second desk.");
check("No new heap blocks", op_calls == calls && !op_invalid, "Use existing marks and pool slots.");
int fewer = live ? collect(&p, roots, 2) : -1;
check("One desk closes", fewer == 1 && p.count == 2 && op_live == 2 && p.nodes[0] == b && p.nodes[1] == shared && !p.nodes[2], "Keep the shared child and the remaining desk.");
if (fewer == 1) collect(&p, NULL, 0);
check("Empty again", !op_live && !op_invalid && collect(&p, NULL, 0) == 0, "A repeated sweep of an empty pool must be safe.");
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

static void visit(Node *p) {
    if (!p || p->marked) return;
    p->marked = 1;
    visit(p->left);
    visit(p->right);
}

int collect(Pool *pool, Node *roots[], int n) {
    int before = pool->count;
    for (int i = 0; i < before; i++) pool->nodes[i]->marked = 0;
    for (int i = 0; i < n; i++) visit(roots[i]);
    int kept = 0;
    for (int i = 0; i < before; i++) {
        Node *p = pool->nodes[i];
        if (!p->marked) {
            free(p);
        } else {
            p->marked = 0;
            pool->nodes[kept++] = p;
        }
    }
    for (int i = kept; i < before; i++) pool->nodes[i] = NULL;
    pool->count = kept;
    return before - kept;
}
```

## Restored

The orphaned loop disappears. A shared clip plays to the end of the broadcast and the final desk releases the rest.
