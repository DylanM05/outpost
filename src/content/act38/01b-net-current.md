---
id: c-net-current
kind: code
language: c
title: Account for the return line
system: Current meter
symbol: instrument
scene: tests
skills: c-values
---

## Briefing

The meter counts current on both cables. Current flowing back to the station offsets the incoming reading.

## Objective

Write `int net(int incoming, int returning)`. Return incoming amps minus returning amps, including negative results. For example, `net(2, 5)` returns `-3`.

Write only the function. Outpost supplies `main` to call it on Run and Submit. The inputs are small enough for `int` arithmetic.

## Concept

The first `int` in `int twice(int n) { return n * 2; }` is the result type. The second gives the parameter its type. List each parameter with its own type. Put the calculation after `return` and finish the statement with a semicolon. Printing the answer alone would leave the caller without a number.

## Hints

1. Start with the incoming reading.
2. If the return line carries the entire input, the net should be zero.

## Starter: guided

```diff
-    return incoming - returning;
+    // Which direction does the return current flow?
+    return incoming + returning;
```

## Starter: standard

```c
int net(int incoming, int returning) {
    return 0;
}
```

## Starter: challenge

```c

```

## Checks

```c
expect_int("Return cable idle", net(6, 0), 6);
expect_int("Two amps returning", net(6, 2), 4);
```

## Hidden checks

```c
expect_int("Reverse flow", net(1, 8), -7);
expect_int("Balanced", net(4, 4), 0);
```

## Solution

```c
int net(int incoming, int returning) {
    return incoming - returning;
}
```

## Restored

The needle finally crosses zero when power flows back uphill.
