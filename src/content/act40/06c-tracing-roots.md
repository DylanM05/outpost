---
id: c-tracing-roots
kind: code
language: c
title: Scan every live desk
system: Root scanner
symbol: controller
scene: tests
skills: c-tracing
---

## Briefing

A single playlist can be open at multiple desks. The exchange must combine their reachable sets without counting the same clip twice.

## Objective

Keep the supplied definitions. Use the supplied `mark` helper. Write `int scan_roots(Node *roots[], int n)`. Visit the first n roots and return the number of newly marked nodes in total. Keep existing marks and the root array intact. Null slots and duplicates are valid. For zero roots return 0, even when roots is NULL. The graph holds at most 64 nodes.

## Concept

Every root shares the same set of marks for this collection pass. If two traversals reach the same node, the second visit contributes zero. Resetting marks between roots would lose information needed to preserve earlier playlists. Add the number returned by each call even if two desks share a recording.

## Hints

1. Start the total at zero.
2. A root can contribute an entire group of nodes.

## Starter: guided

```diff
-    for (int i = 0; i < n; i++) total += mark(roots[i]);
+    // Where did the earlier desks’ contributions go?
+    for (int i = 0; i < n; i++) total = mark(roots[i]);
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
    if (!p || p->marked) return 0;
    p->marked = 1;
    int added = 1;
    added += mark(p->left);
    added += mark(p->right);
    return added;
}

int scan_roots(Node *roots[], int n) {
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

int mark(Node *p) {
    if (!p || p->marked) return 0;
    p->marked = 1;
    int added = 1;
    added += mark(p->left);
    added += mark(p->right);
    return added;
}
```

## Checks

```c
Node a = {1}, b = {2}, c = {3};
a.right = &b;
Node *roots[] = {&a, NULL, &c, &a};
int n = scan_roots(roots, 4);
check("All desks", a.marked && b.marked && c.marked, "Visit each root and its descendants.");
expect_int("Unique recordings", n, 3);
```

## Hidden checks

```c
Node a = {1}, b = {2}, c = {3};
a.marked = 1;
Node *roots[] = {&a, &b, &c};
check("Keep earlier marks", scan_roots(roots, 2) == 1 && a.marked && b.marked && !c.marked && roots[0] == &a, "Count only new marks within the requested range.");
expect_int("Empty", scan_roots(NULL, 0), 0);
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

int scan_roots(Node *roots[], int n) {
    int total = 0;
    for (int i = 0; i < n; i++) total += mark(roots[i]);
    return total;
}
```

## Restored

The exchange recognizes every live playlist, even when two desks share an ending.
