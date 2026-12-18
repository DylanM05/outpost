---
id: go-crate-record
kind: code
language: go
title: Give each crate a weight record
system: Weigh bridge
symbol: instrument
scene: tests
skills: go-structs
---

## Briefing

Loose labels make it too easy to mistake the weight of a crate for the number of items inside it. Keep those measurements together.

## Objective

Define `type Crate struct` with fields `ID string`, `Units int` and `EachKG int`. Write `func weight(c Crate) int` to return the total kilograms. A crate with 3 units weighing 4 kg each weighs 12 kg. An empty crate contributes zero.

## Concept

A struct groups named fields of different types. For example, `type Shelf struct { Name string; Slots int }` describes a shelf. Construct one with `s := Shelf{Name: "N", Slots: 5}`. Use `s.Slots` to read a field. Omitted integer fields start at zero.

## Hints

1. Write a literal for one crate and identify the two numeric fields.
2. Each unit adds the same amount to the total.

## Starter: guided

```diff
-    return c.Units * c.EachKG
+    // Does the label describe one unit or the whole crate?
+    return c.EachKG
```

## Starter: standard

```go
package main

type Crate struct {
    ID string
    Units int
    EachKG int
}

func weight(c Crate) int {
    return 0
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("One coil", weight(Crate{ID:"coil", Units:1, EachKG:6}), 6)
expect("Three batteries", weight(Crate{ID:"bat", Units:3, EachKG:4}), 12)
```

## Hidden checks

```go
expect("Empty box", weight(Crate{EachKG:5}), 0)
expect("Light components", weight(Crate{Units:27, EachKG:1}), 27)
```

## Solution

```go
package main

type Crate struct {
    ID string
    Units int
    EachKG int
}

func weight(c Crate) int {
    return c.Units * c.EachKG
}
```

## Restored

The bridge displays the weight of each packed crate.
