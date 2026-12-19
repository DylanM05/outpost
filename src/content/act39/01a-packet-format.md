---
id: c-packet-format
kind: predict
language: c
title: Read the active field
system: Packet decoder
symbol: instrument
scene: console
skills: c-records, reading-code
---

## Briefing

The train recorder packs a single pulse or a pair of readings into the same space. The format can change between packets.

## Objective

Look at the tag on each packet to decide which part of the union gets printed. Type each line exactly as it prints.

## Concept

A struct reserves space for all its fields. A union shares space among its alternatives. Write one alternative and use an accompanying tag to remember which one to read. Here `kind` is the tag. `value.pair` is itself a struct, so both members of the pair can be active together.

When a new reading replaces a pair, update the tag too. Code that relies on the previous representation can misinterpret the shared bytes.

## Hints

1. Follow the tag at each call to print_packet.
2. The second call uses the new single pulse.

## Program

```c
#include <stdio.h>

typedef enum { PULSE, PAIR } Kind;

typedef struct {
    Kind kind;
    union {
        int pulse;
        struct { int left, right; } pair;
    } value;
} Packet;

void print_packet(Packet p) {
    if (p.kind == PULSE) printf("%d\n", p.value.pulse);
    else printf("%d %d\n", p.value.pair.left, p.value.pair.right);
}

int main(void) {
    Packet p = {.kind = PAIR, .value.pair = {3, 8}};
    print_packet(p);
    p.kind = PULSE;
    p.value.pulse = 6;
    print_packet(p);
    return 0;
}
```

## Output

```text
3 8
6
```

## Restored

The recorder can switch formats without mixing two readings.
