---
id: c-tracing-cycle
kind: predict
language: c
title: Spot an abandoned cycle
system: Root scanner
symbol: controller
scene: console
skills: c-tracing, reading-code
---

## Briefing

Two clips refer to one another. The final playback desk closes, yet both counters stay above zero. Predict the diagnostic before changing the collector.

## Objective

Draw the links between the clips. Which references remain when the desk lets go? Type each line exactly as it prints.

## Concept

A root is a reference held directly by the running application. A reachable object is one you can get to by following links from a root. A cycle can keep its own reference counts positive even after all roots disappear. A tracing collector starts from roots and follows outgoing links. It can then reclaim everything it never reached.

This diagnostic uses two local records to model the counts. The external owner initially holds a reference to a. Each record also has one incoming link from the other.

## Hints

1. The two incoming references to a come from the desk and b.
2. Clearing the desk drops just the external claim.

## Program

```c
#include <stdio.h>

typedef struct Clip {
    int refs;
    struct Clip *next;
} Clip;

int main(void) {
    Clip a = {2, NULL};
    Clip b = {1, &a};
    a.next = &b;
    Clip *desk = &a;
    desk->refs--;
    desk = NULL;
    printf("roots %d\n", desk != NULL);
    printf("claims %d %d\n", a.refs, b.refs);
    return 0;
}
```

## Output

```text
roots 0
claims 1 1
```

## Restored

The trace explains why a closed playlist still occupies the exchange.
