---
id: go-count-runs
kind: code
language: go
title: Count trips to the summit
system: Sorting platform
symbol: equipment
scene: tests
skills: go-collections
---

## Briefing

The platform sends one load at a time. A zero marks an empty test run, and a negative number marks a canceled trip.

## Objective

Return the sum of strictly positive entries from `func delivered(loads []int) int`. Ignore all other entries. An empty or nil slice contributes zero. For example, `[]int{7, -2, 4}` gives 11.

## Concept

A single `for` loop can visit each element with `for index, value := range loads`. Use `_` in place of the index if you only need the value. An accumulator starts at zero before the loop, changes inside it and becomes the return value after the loop.

## Hints

1. Trace a canceled trip between two real ones.
2. The sign determines whether to add the current value.

## Starter: guided

```diff
-        if kg > 0 {
+        // Which nonzero readings still represent canceled trips?
+        if kg != 0 {
```

## Starter: standard

```go
package main

func delivered(loads []int) int {
    total := 0
    return total
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Two deliveries", delivered([]int{3, 6}), 9)
expect("Canceled trip in between", delivered([]int{7,-2,4}), 11)
```

## Hidden checks

```go
expect("No manifest", delivered(nil), 0)
expect("Only tests and cancellations", delivered([]int{0,-4,-7}), 0)
expect("Repeated values", delivered([]int{2,2,2}), 6)
```

## Solution

```go
package main

func delivered(loads []int) int {
    total := 0
    for _, kg := range loads {
        if kg > 0 {
            total += kg
        }
    }
    return total
}
```

## Restored

The shift total excludes the weight of canceled trips.
