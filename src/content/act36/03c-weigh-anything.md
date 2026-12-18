---
id: go-weigh-anything
kind: code
language: go
title: Weigh cargo through an interface
system: Weigh bridge
symbol: instrument
scene: tests
skills: go-structs
---

## Briefing

Bulk ore reports its weight directly. A pallet reports the number and weight of its cartons. Both have to clear the same gate.

## Objective

Keep the provided `Ore` and `Pallet` types and methods. Define `type Cargo interface` with a single `Weight() int` method. Implement `func allowed(item Cargo, limit int) bool`. Accept weights from zero through the limit inclusive. The gate must also accept other types with that method.

## Concept

Go checks the methods a type provides. A type with `Name() string` satisfies `interface { Name() string }` automatically. A caller holding that interface can ask for the name without knowing which concrete type supplied it. Keep the interface small so more types can satisfy it.

## Hints

1. Write the common method signature inside the interface.
2. Call the method on the interface value once and check both bounds.

## Starter: guided

```diff
-    return kg >= 0 && kg <= limit
+    // What does the gate do at the stated limit?
+    return kg >= 0 && kg < limit
```

## Starter: standard

```go
package main

type Ore int
func (o Ore) Weight() int { return int(o) }

type Pallet struct { Boxes, Each int }
func (p Pallet) Weight() int { return p.Boxes * p.Each }

type Cargo interface { Weight() int }

func allowed(item Cargo, limit int) bool {
    return false
}
```

## Starter: challenge

```go
package main

type Ore int
func (o Ore) Weight() int { return int(o) }

type Pallet struct { Boxes, Each int }
func (p Pallet) Weight() int { return p.Boxes * p.Each }
```

## Checks

```go
expect("Ore under the limit", allowed(Ore(8), 10), true)
expect("Pallet fills the car", allowed(Pallet{Boxes:3, Each:4}, 12), true)
expect("Ore over the limit", allowed(Ore(11), 10), false)
```

## Hidden checks

```go
expect("Reject negative ore", allowed(Ore(-4), 10), false)
expect("Empty pallet", allowed(Pallet{}, 0), true)
expect("Pallet too heavy", allowed(Pallet{Boxes:8, Each:4}, 31), false)
```

## Solution

```go
package main

type Ore int
func (o Ore) Weight() int { return int(o) }

type Pallet struct { Boxes, Each int }
func (p Pallet) Weight() int { return p.Boxes * p.Each }

type Cargo interface { Weight() int }

func allowed(item Cargo, limit int) bool {
    kg := item.Weight()
    return kg >= 0 && kg <= limit
}
```

## Restored

The same gate clears ore and boxed supplies without asking how they were packed.
