---
id: c-arena-offset
kind: predict
language: c
title: Trace scratch storage
system: Scratch arena
symbol: controller
scene: console
skills: c-arenas, reading-code
---

## Briefing

The exchange formats hundreds of short messages per shift. An operator sketches a single scratch area with a movable cursor.

## Objective

Track the next free byte and the space left after each allocation. Type each line exactly as it prints.

## Concept

An arena lends out slices of one larger block. The cursor counts bytes already reserved. A request starts at the current cursor and moves it forward. Resetting the cursor makes every old reservation available for reuse, so clients must finish using old slices first. Resetting alone does not erase the bytes.

## Hints

1. Before the second reservation the cursor has moved by three bytes.
2. After the reset, the next reservation starts at offset zero.

## Program

```c
#include <stdio.h>

int main(void) {
    unsigned char bytes[12] = {0};
    size_t used = 0;
    bytes[used] = 9;
    used += 3;
    printf("next %zu\n", used);
    used += 5;
    printf("spare %zu\n", sizeof bytes - used);
    used = 0;
    printf("%zu %u\n", used, (unsigned)bytes[0]);
    return 0;
}
```

## Output

```text
next 3
spare 4
0 9
```

## Restored

The shift log now distinguishes a reset from a wipe.
