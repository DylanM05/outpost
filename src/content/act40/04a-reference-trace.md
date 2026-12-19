---
id: c-reference-trace
kind: predict
language: c
title: Count the owners
system: Share counter
symbol: instrument
scene: console
skills: c-references, reading-code
---

## Briefing

Two playback desks share the same clip. A temporary listener borrows it while one desk closes.

## Objective

Follow the count through both pointers. What value can the listener see after each change? Type each line exactly as it prints.

## Concept

Reference counting is a convention. Every owner contributes one count. A borrower may use a live object for a shorter period without changing that count. Copying a C pointer never adjusts the number automatically. The code responsible for establishing a new owner must increment it. The last owner is responsible for destruction.

## Hints

1. The temporary listener borrows the clip.
2. The two owning pointers reach the same counter.

## Program

```c
#include <stdio.h>

int main(void) {
    unsigned refs = 1;
    unsigned *desk = &refs;
    (*desk)++;
    const unsigned *listener = desk;
    printf("%u\n", *listener);
    (*desk)--;
    printf("%u\n", refs);
    return 0;
}
```

## Output

```text
2
1
```

## Restored

The listener leaves without consuming an owner’s reference.
