---
id: go-draw-power
kind: code
language: go
title: Debit the shared battery
system: Brake controls
symbol: equipment
scene: tests
skills: go-pointers
---

## Briefing

Each lift trip draws power from a shared battery. A failed request must leave enough power for an emergency return.

## Objective

Write `func draw(charge *int, cost int) bool`. Reject a nil pointer, a negative cost or a cost greater than the charge. On success subtract the cost from the pointed-to charge and return true. Otherwise leave the charge alone and return false. A zero cost is valid for a nonnegative charge.

## Concept

A nil pointer has no value to read. Go evaluates `||` from left to right and stops after the first true condition. A guard like `p == nil || *p < 0` therefore checks for an address before reading it. Put all rejection checks before the mutation.

## Hints

1. The pointer can be absent. Check it before dereferencing.
2. Write the result through `*charge` so the caller observes the debit.

## Starter: guided

```diff
-    *charge -= cost
+    // Which side of the assignment changes the shared battery?
+    cost = *charge - cost
```

## Starter: standard

```go
package main

func draw(charge *int, cost int) bool {
    return false
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
battery := 15
expect("A trip is authorized", draw(&battery, 4), true)
expect("Charge after the trip", battery, 11)
expect("An absent battery cannot pay", draw(nil, 1), false)
```

## Hidden checks

```go
n := 8
ok := draw(&n, 9)
expect("An overdraft changes nothing", !ok && n == 8, true)
neg := draw(&n, -4)
expect("A negative request changes nothing", !neg && n == 8, true)
all := draw(&n, 8)
expect("The last unit is usable", all && n == 0, true)
expect("Free work is allowed", draw(&n, 0), true)
```

## Solution

```go
package main

func draw(charge *int, cost int) bool {
    if charge == nil || cost < 0 || cost > *charge {
        return false
    }
    *charge -= cost
    return true
}
```

## Restored

The power gauge drops immediately after a paid trip.
