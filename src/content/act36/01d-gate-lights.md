---
id: go-gate-lights
kind: code
language: go
title: Set the gate light
system: Hoist console
symbol: instrument
scene: tests
skills: go-values
---

## Briefing

The platform light shows green at the exact weight limit. The next crew needs a separate signal for a full lift.

## Objective

Implement `func light(load, limit int) string` for nonnegative inputs. Return `"red"` above the limit, `"amber"` exactly at the limit and `"green"` below it. An empty platform with a zero limit is full.

## Concept

An `if` tests a Boolean expression. Go requires braces, with the opening brace on the same line. A `return` ends the function immediately, so a later condition sees only inputs that survived earlier tests. For example, after `if n < 0 { return "debt" }` the remaining values include zero. Make sure every path returns a value. The real Go compiler rejects a function that can reach its end without one, but Outpost's runner lets it through.

## Hints

1. Trace the two comparisons with load and limit both equal to 30.
2. Reserve equality for the amber branch.

## Starter: guided

```diff
-    if load > limit {
+    // Can an exactly full lift reach the amber branch?
+    if load >= limit {
```

## Starter: standard

```go
package main

func light(load, limit int) string {
    return ""
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Overweight", light(31, 30), "red")
expect("At capacity", light(30, 30), "amber")
expect("Space remains", light(2, 30), "green")
```

## Hidden checks

```go
expect("Closed lift", light(0, 0), "amber")
expect("One kilogram free", light(99, 100), "green")
```

## Solution

```go
package main

func light(load, limit int) string {
    if load > limit {
        return "red"
    }
    if load == limit {
        return "amber"
    }
    return "green"
}
```

## Restored

The handler sees amber on the last safe crate and closes the gate.
