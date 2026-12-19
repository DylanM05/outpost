---
id: go-storm-dispatch
kind: code
language: go
title: Dispatch the last car before the storm
system: Storm dispatch
symbol: controller
scene: tests
skills: go-collections, go-pointers, go-structs
assessment: true
---

## Briefing

The pass closes in ten minutes. The belt is sending duplicate scans, and some crates weigh more than the space left. Produce a manifest and update the live gauge for the last trip.

## Objective

Use the supplied `Crate` and `Car` structs. Implement `func dispatch(car *Car, scans []Crate) []string`.

- Start with the car’s existing load. Visit scans in order. Skip an empty ID, a nonpositive weight, a crate that would exceed `Limit`, or an ID already accepted during this call.
- Only successful loading reserves an ID. A later corrected scan can fit even if an earlier one was too heavy. Continue after a rejected scan.
- Return accepted IDs in order and update `car.Loaded`. Leave the input slice and limit untouched. Return a non-nil empty slice if nothing fits or the car is nil. Assume `0 <= Loaded <= Limit` on entry.

With 4 kg aboard a 10 kg car, scans `A:7, B:2, A:4, B:1` load B and then A. The final gauge reads 10.

## Concept

The manifest and gauge describe the same decisions. A membership map can answer whether an ID has boarded, while a slice records the order of successful loads. A pointer makes the final gauge visible to the crew that dispatched the car.

## Hints

1. Start with an empty manifest and handle a missing car before reading its fields.
2. Make rejection leave both the ID map and the gauge unchanged.
3. Record the ID, add its weight and append to the manifest together.

## Starter

```go
package main

type Crate struct { ID string; KG int }
type Car struct { Limit, Loaded int }

func dispatch(car *Car, scans []Crate) []string {
    return []string{}
}
```

## Checks

```go
car := &Car{Limit:10, Loaded:4}
scans := []Crate{{"A",7},{"B",2},{"A",4},{"B",1}}
expect("A corrected scan can board after a rejection", dispatch(car, scans), []string{"B","A"})
expect("The final gauge includes the original load", car.Loaded, 10)
second := &Car{Limit:50}
expect("A repeat scan never boards twice", dispatch(second, []Crate{{"X",4},{"X",2},{"Z",1}}), []string{"X","Z"})
expect("Only loaded crates affect the gauge", second.Loaded, 5)
```

## Hidden checks

```go
car := &Car{Limit:12, Loaded:2}
scans := []Crate{{"",2},{"N",-8},{"K",0},{"N",3},{"K",4}}
original := append([]Crate{}, scans...)
expect("Bad scans leave the ID available", dispatch(car, scans), []string{"N","K"})
expect("Cargo records remain intact", scans, original)
expect("The gauge changes but the limit stays fixed", []int{car.Loaded,car.Limit}, []int{9,12})
expect("IDs are local to this dispatch", dispatch(car, []Crate{{"N",3}}), []string{"N"})
expect("No car", dispatch(nil, scans), []string{})
expect("Full car", dispatch(car, []Crate{{"W",1}}), []string{})
expect("No cargo", dispatch(&Car{Limit:2}, nil), []string{})
```

## Solution

```go
package main

type Crate struct { ID string; KG int }
type Car struct { Limit, Loaded int }

func dispatch(car *Car, scans []Crate) []string {
    manifest := make([]string, 0)
    if car == nil {
        return manifest
    }
    aboard := make(map[string]bool)
    for _, box := range scans {
        if box.ID == "" || box.KG <= 0 || aboard[box.ID] {
            continue
        }
        if box.KG > car.Limit - car.Loaded {
            continue
        }
        aboard[box.ID] = true
        car.Loaded += box.KG
        manifest = append(manifest, box.ID)
    }
    return manifest
}
```

## Restored

The lift climbs away from the valley. The crew at the summit reads the manifest in boarding order and confirms the gauge.

## Explain

A crate is too heavy on the first scan. A corrected scan with the same ID fits. When should dispatch mark the ID as used?

Model answer: The first scan did not put cargo on the car. Record the ID only when the load increases so a correction can succeed and a duplicate cannot load it again.

1. As soon as a scan has a nonempty ID.
   Why not: A rejected weight would prevent a later correction.
2. (correct) When the crate is accepted.
3. After every scan in the batch has been processed.
   Why not: A duplicate could be loaded twice before the batch ends.
