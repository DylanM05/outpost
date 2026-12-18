---
id: c-lamp-mode
kind: code
language: c
title: Route a mode to its lamp
system: Warning lamps
symbol: equipment
scene: tests
skills: c-bits
---

## Briefing

The three lamps share a driver. Only one lamp should light for the current breaker mode.

## Objective

Declare `typedef enum { IDLE, FEEDING, TRIPPED } Mode;`. Write `int lamp(Mode mode)`. Return 2 for IDLE, 5 for FEEDING, 9 for TRIPPED and -1 for any other value.

## Concept

An enum gives names to integer constants. Without explicit numbers the first is zero and the rest increase by one. A `switch` selects a matching `case`, or `default` if none match. A `return` leaves the function immediately. In a case without a return, use `break` unless you intend to continue into the next case.

## Hints

1. Keep lamp numbers separate from the values in the enum.
2. The trip lamp uses the highest number.

## Starter: guided

```diff
-        case TRIPPED: return 9;
+        // Which lamp is wired to the trip contact?
+        case TRIPPED: return 5;
```

## Starter: standard

```c
typedef enum { IDLE, FEEDING, TRIPPED } Mode;

int lamp(Mode mode) {
    switch (mode) {
        default: return -1;
    }
}
```

## Starter: challenge

```c
typedef enum { IDLE, FEEDING, TRIPPED } Mode;
```

## Checks

```c
expect_int("Idle", lamp(IDLE), 2);
expect_int("Supplying power", lamp(FEEDING), 5);
expect_int("Trip", lamp(TRIPPED), 9);
```

## Hidden checks

```c
expect_int("Unknown mode", lamp((Mode)17), -1);
```

## Solution

```c
typedef enum { IDLE, FEEDING, TRIPPED } Mode;

int lamp(Mode mode) {
    switch (mode) {
        case IDLE: return 2;
        case FEEDING: return 5;
        case TRIPPED: return 9;
        default: return -1;
    }
}
```

## Restored

The driver stops confusing a tripped breaker with a healthy one.
