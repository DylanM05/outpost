---
id: go-lock-car
kind: code
language: go
title: Seal the car once
system: Brake controls
symbol: equipment
scene: tests
skills: go-pointers, go-structs
---

## Briefing

Two crews can reach the same seal lever. Only the first pull should authorize departure.

## Objective

Declare `type Lift struct` with fields `KG int` and `Sealed bool`. Implement `func (l *Lift) Seal() bool`. Return true and mark the original lift sealed only when it exists, has positive weight and is currently unsealed. Return false without changing anything otherwise. Preserve the weight.

## Concept

A pointer receiver lets a method modify the original struct. Go follows the pointer for a field selector, so `l.Sealed = true` writes through `l`. Check `l == nil` before using any fields. A second call sees the result of the first.

## Hints

1. Separate the conditions that stop the operation from the one assignment that performs it.
2. A repeated call should see the seal that is already there.

## Starter: guided

```diff
-    if l == nil || l.KG <= 0 || l.Sealed {
+    // What prevents a second departure for the same load?
+    if l == nil || l.KG <= 0 {
```

## Starter: standard

```go
package main

type Lift struct { KG int; Sealed bool }

func (l *Lift) Seal() bool {
    return false
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
car := &Lift{KG:9}
expect("A loaded car seals", car.Seal(), true)
expect("A second pull is refused", car.Seal(), false)
expect("The original car has a seal", car.Sealed, true)
```

## Hidden checks

```go
var absent *Lift
expect("Absent car", absent.Seal(), false)
empty := &Lift{}
ok := empty.Seal()
expect("Empty car stays open", !ok && !empty.Sealed, true)
car := &Lift{KG:12}
car.Seal()
expect("Sealing preserves weight", car.KG, 12)
neg := &Lift{KG:-1}
expect("Negative weight fails", neg.Seal(), false)
```

## Solution

```go
package main

type Lift struct { KG int; Sealed bool }

func (l *Lift) Seal() bool {
    if l == nil || l.KG <= 0 || l.Sealed {
        return false
    }
    l.Sealed = true
    return true
}
```

## Restored

One pull now seals the load. A second pull leaves the departure count unchanged.
