---
id: c-packet-total
kind: code
language: c
title: Decode a mixed packet stream
system: Packet decoder
symbol: instrument
scene: tests
skills: c-records
---

## Briefing

The playback desk displays the total energy recorded in a strip of packets. Some packets came from paired sensors.

## Objective

Keep the supplied types. Write `int energy(const Packet packets[], int count)`. Add each PULSE value and both components of every PAIR. Ignore unknown tags. The count is nonnegative, the inputs are small and the total of an empty strip is zero.

## Concept

First choose a packet using its index. Next read its tag, then the corresponding union field. With a local pointer `const Packet *p = &packets[i];` you can use `p->value.pair.left`. A switch with one case per known tag also leaves a place to handle future formats.

## Hints

1. The tag lives outside the union.
2. Include both sides of a pair exactly once.

## Starter: guided

```diff
-        if (p->kind == PAIR) total += p->value.pair.left + p->value.pair.right;
+        // Which sensor is missing from this sum?
+        if (p->kind == PAIR) total += p->value.pair.left;
```

## Starter: standard

```c
typedef enum { PULSE, PAIR } Kind;

typedef struct {
    Kind kind;
    union {
        int pulse;
        struct { int left, right; } pair;
    } value;
} Packet;

int energy(const Packet packets[], int count) {
    return 0;
}
```

## Starter: challenge

```c
typedef enum { PULSE, PAIR } Kind;

typedef struct {
    Kind kind;
    union {
        int pulse;
        struct { int left, right; } pair;
    } value;
} Packet;
```

## Checks

```c
Packet strip[] = {{PULSE, {.pulse = 7}}, {PAIR, {.pair = {2, 9}}}};
expect_int("One pulse", energy(strip, 1), 7);
expect_int("Both sensors", energy(strip, 2), 18);
```

## Hidden checks

```c
Packet strip[] = {{(Kind)22, {.pulse = 7}}, {PAIR, {.pair = {-1, 3}}}, {PULSE, {.pulse = 4}}};
expect_int("Unknown tag", energy(strip, 3), 6);
expect_int("Empty", energy(strip, 0), 0);
```

## Solution

```c
typedef enum { PULSE, PAIR } Kind;

typedef struct {
    Kind kind;
    union {
        int pulse;
        struct { int left, right; } pair;
    } value;
} Packet;

int energy(const Packet packets[], int count) {
    int total = 0;
    for (int i = 0; i < count; i++) {
        const Packet *p = &packets[i];
        if (p->kind == PULSE) total += p->value.pulse;
        if (p->kind == PAIR) total += p->value.pair.left + p->value.pair.right;
    }
    return total;
}
```

## Restored

The playback desk reads both packet formats from a single strip.
