---
id: go-room-left
kind: code
language: go
title: Calculate spare capacity
system: Hoist console
symbol: instrument
scene: tests
skills: go-values
---

## Briefing

The lift weighs the cargo but the display still shows the original limit after loading.

## Objective

Write `func room(limit, loaded int) int`. Return the limit minus the current load in kilograms. Keep negative values so the operator can see the size of an overload. For example, `room(80, 95)` returns `-15`.

Keep `package main` at the top. Outpost supplies the function that calls your code during checks.

## Concept

A Go function starts with `func`, then its name, parameters and result type. In `func add(a, b int) int`, both inputs and the output are integers. The body can send the result back with `return a + b`. Printing a number leaves the caller without a result.

## Hints

1. Write down the reading when the lift is empty.
2. Which quantity gets smaller as cargo arrives?

## Starter: guided

```diff
-    return limit - loaded
+    // Should placing a crate on the lift increase the room left?
+    return limit + loaded
```

## Starter: standard

```go
package main

func room(limit, loaded int) int {
    return 0
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Empty lift", room(80, 0), 80)
expect("One 15 kg crate", room(80, 15), 65)
```

## Hidden checks

```go
expect("Full lift", room(17, 17), 0)
expect("Keep the overload", room(80, 95), -15)
```

## Solution

```go
package main

func room(limit, loaded int) int {
    return limit - loaded
}
```

## Restored

The operator can read the spare capacity without doing mental arithmetic.
