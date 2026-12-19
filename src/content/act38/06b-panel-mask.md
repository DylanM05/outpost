---
id: c-panel-mask
kind: predict
language: c
title: Trace a panel of flags
system: Warning lamps
symbol: equipment
scene: console
skills: c-bits, reading-code
---

## Briefing

A breaker has several independent warnings. The desk encodes all of them in one unsigned number.

## Objective

Track the heat and open bits separately as flags are combined and cleared. Type each line exactly as it prints.

## Concept

A bit holds a zero or one. `1u << n` shifts an unsigned one left by n places. The first three masks are 1, 2 and 4. Bitwise OR `|` combines flags. Bitwise AND `&` keeps only the bits present on both sides. `~` flips every bit, so AND with an inverted mask clears only the selected flags. `%u` prints an unsigned integer in decimal.

## Hints

1. Combine the values 1 and 4 to find the first reading.
2. After the low bit is cleared, check the bit with value 4.

## Program

```c
#include <stdio.h>

int main(void) {
    unsigned heat = 1u << 0;
    unsigned open = 1u << 2;
    unsigned flags = heat | open;
    printf("%u\n", flags);
    flags &= ~heat;
    printf("%u %u\n", flags & heat, flags & open);
    return 0;
}
```

## Output

```text
5
0 4
```

## Restored

The operator clears the heat warning without silencing the open contact.
