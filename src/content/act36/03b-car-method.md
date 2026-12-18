---
id: go-car-method
kind: code
language: go
title: Put the capacity check on the car
system: Weigh bridge
symbol: instrument
scene: tests
skills: go-structs
---

## Briefing

The upper and lower cars have different limits. The station needs to ask each car whether it can take one more crate.

## Objective

Create `type Car struct` with `Limit` and `Loaded` integer fields. Give it a value receiver method `func (c Car) Fits(kg int) bool`. A nonnegative load fits when its addition leaves the car at or below its limit. Never accept a negative load. The call must leave the car unchanged.

## Concept

A receiver before a function name attaches a method to a type. In `func (s Shelf) Full() bool { return s.Slots == 0 }`, the receiver `s` holds a copy of the shelf at the call site. Call it as `shelf.Full()`. The logical operator `&&` requires both conditions to hold.

## Hints

1. Compare the requested kilograms to the space still available.
2. Check what your method returns for a negative request.

## Starter: guided

```diff
-    return kg >= 0 && kg <= c.Limit - c.Loaded
+    // Should a faulty negative reading grant permission to load?
+    return kg <= c.Limit - c.Loaded
```

## Starter: standard

```go
package main

type Car struct { Limit, Loaded int }

func (c Car) Fits(kg int) bool {
    return false
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
car := Car{Limit:30, Loaded:17}
expect("Exactly the remaining space", car.Fits(13), true)
expect("One kilogram too heavy", car.Fits(14), false)
expect("Negative request", car.Fits(-1), false)
```

## Hidden checks

```go
car := Car{Limit:4, Loaded:4}
expect("Zero fits in a full car", car.Fits(0), true)
expect("Queries leave state alone", car.Loaded, 4)
expect("Different car, different limit", Car{Limit:11}.Fits(8), true)
```

## Solution

```go
package main

type Car struct {
    Limit int
    Loaded int
}

func (c Car) Fits(kg int) bool {
    return kg >= 0 && kg <= c.Limit - c.Loaded
}
```

## Restored

Operators can check each car separately before loading.
