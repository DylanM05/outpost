---
id: c-tracing-mark
kind: code
language: c
title: Follow both links
system: Root scanner
symbol: controller
scene: tests
skills: c-tracing
---

## Briefing

The exchange maps each recording to two optional recommendations. Starting from a live recording, highlight everything playback can reach.

## Objective

Keep the supplied definitions. Write `int mark(Node *p)`. Mark each newly reached node with 1 and return the number of new marks. Stop at NULL or a node already marked. Follow left and right links. Graphs have at most 64 nodes, may contain cycles and can share children. Leave ids and links intact.

## Concept

A traversal must leave a mark before it descends. Otherwise a link back to the start can call the same function indefinitely. A mark doubles as a visited flag and as evidence for the later sweep. Count this node once and accumulate the new marks from each branch in separate statements.

## Hints

1. A null pointer and an existing mark both contribute zero.
2. Set the current mark before either recursive call.

## Starter: guided

```diff
-    added += mark(p->right);
+    // Which branch has not been visited yet?
+    added += mark(p->left);
```

## Starter: standard

```c
#include <stdlib.h>

typedef struct Node {
    int id;
    int marked;
    struct Node *left, *right;
} Node;

int mark(Node *p) {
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
```

## Checks

```c
Node a = {1, 0, NULL, NULL}, b = {2, 0, NULL, NULL};
a.left = &a;
a.right = &b;
b.left = &a;
int count = mark(&a);
check("Stop at a cycle", a.marked == 1 && !mark(&a), "Mark a before following its self-link.");
check("Visit the other branch", count == 2 && b.marked == 1, "The right link leads to a new recording.");
```

## Hidden checks

```c
Node a = {1}, b = {2}, c = {3}, hidden = {4};
a.left = &b;
a.right = &c;
b.right = &c;
hidden.left = &a;
check("Shared child", mark(&a) == 3 && !hidden.marked && b.marked && c.marked, "Count a shared child once and follow only outgoing edges.");
check("Preserve graph", a.id == 1 && a.left == &b && a.right == &c && b.right == &c && !mark(NULL), "Keep every link intact.");
```

## Solution

```c
#include <stdlib.h>

typedef struct Node {
    int id;
    int marked;
    struct Node *left, *right;
} Node;

int mark(Node *p) {
    if (!p || p->marked) return 0;
    p->marked = 1;
    int added = 1;
    added += mark(p->left);
    added += mark(p->right);
    return added;
}
```

## Restored

The playback map highlights a loop once and still follows its exit.
