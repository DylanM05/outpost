---
id: go-split-convoy
kind: code
language: go
title: Collect the loads that fit
system: Sorting platform
symbol: equipment
scene: tests
skills: go-collections
---

## Briefing

The smaller car needs a shortlist. The dispatcher will use the original manifest again when the larger car returns.

## Objective

Write `func shortlist(loads []int, limit int) []int`. Return a new, non-nil slice of the positive weights at or below `limit`, in arrival order. Preserve repeats. The result must have its own storage. Changing an element of it must leave the input intact.

## Concept

`make([]int, 0)` creates an empty slice. `append(result, kg)` returns a slice that includes the new value. Always assign its return value, since adding an element can allocate a larger array. Starting with `loads[:0]` would reuse the original storage and could overwrite the manifest.

## Hints

1. Start with an empty result even if all loads are too heavy.
2. Check each weight against zero and the upper limit before appending.

## Starter: guided

```diff
-        if kg > 0 && kg <= limit {
+        // Is a zero-weight test run a shipment?
+        if kg >= 0 && kg <= limit {
```

## Starter: standard

```go
package main

func shortlist(loads []int, limit int) []int {
    result := make([]int, 0)
    return result
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Keep repeats and order", shortlist([]int{8,2,12,8},8), []int{8,2,8})
expect("Skip test runs", shortlist([]int{0,1,-1},3), []int{1})
```

## Hidden checks

```go
expect("Empty result is an initialized slice", shortlist(nil, 9), []int{})
input := []int{12,2,8}
result := shortlist(input, 10)
if len(result) > 0 { result[0] = 99 }
expect("Output storage is separate", input, []int{12,2,8})
expect("Nothing fits", shortlist([]int{9,14}, 8), []int{})
```

## Solution

```go
package main

func shortlist(loads []int, limit int) []int {
    result := make([]int, 0)
    for _, kg := range loads {
        if kg > 0 && kg <= limit {
            result = append(result, kg)
        }
    }
    return result
}
```

## Restored

The smaller car gets a shortlist and the dispatcher keeps the full manifest.
