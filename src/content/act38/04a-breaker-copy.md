---
id: c-breaker-copy
kind: predict
language: c
title: Read the inspection copy
system: Breaker desk
symbol: controller
scene: console
skills: c-records, reading-code
---

## Briefing

An inspector tests a proposed limit on a spare record. Decide whether the live setting changed too.

## Objective

Keep separate readings for the live breaker and the trial copy. Type each line exactly as it prints.

## Concept

A `struct` puts related fields into one value. `typedef` gives this type the short name `Breaker`. Dot syntax reads or changes one field. An initializer can name the fields with `.field = value`. Assigning one struct to another copies its fields. Here both fields are plain integers, so changing the copy has no effect on the original.

## Hints

1. Write separate rows for live and trial.
2. Only one of those rows receives a new limit.

## Program

```c
#include <stdio.h>

typedef struct {
    int amps;
    int limit;
} Breaker;

int main(void) {
    Breaker live = {.amps = 8, .limit = 10};
    Breaker trial = live;
    trial.limit += 3;
    printf("%d %d\n", live.limit, trial.limit);
    printf("%d\n", trial.limit - trial.amps);
    return 0;
}
```

## Output

```text
10 13
5
```

## Restored

The inspector can rehearse the adjustment without changing the live limit.
