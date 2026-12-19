---
id: c-rail-slots
kind: predict
language: c
title: Find the last slot
system: Fuse rail
symbol: equipment
scene: console
skills: c-arrays, reading-code
---

## Briefing

A technician added a fuse to the end of the rail. Check which slot the diagnostic actually reads.

## Objective

Work out the slot count, then trace the update to the second slot. Type each line exactly as it prints.

## Concept

An array stores consecutive elements of the same type. The first index is zero. Here `sizeof rail` counts bytes for the entire array and `sizeof rail[0]` counts bytes for one element. Divide to obtain the element count. The result has type `size_t` and prints with `%zu`.

Use this calculation where the array is defined. An array parameter in a function receives a pointer, so the caller should also pass a count.

## Hints

1. Count the initializers inside the braces.
2. The final valid index is one below the count.

## Program

```c
#include <stdio.h>

int main(void) {
    int rail[] = {7, 2, 9, 4};
    size_t count = sizeof rail / sizeof rail[0];
    rail[1] += rail[0];
    printf("%zu %d\n", count, rail[1]);
    printf("%d\n", rail[count - 1]);
    return 0;
}
```

## Output

```text
4 9
4
```

## Restored

The last fuse has its own address on the display.
