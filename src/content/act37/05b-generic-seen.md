---
id: go-generic-seen
kind: code
language: go
title: Keep the first notice for each key
system: Filter bench
symbol: controller
scene: tests
skills: go-generics
---

## Briefing

Repeated status reports arrive with both text IDs and numeric sequence numbers. Keep their first appearances in radio order.

## Objective

Write `func unique[T comparable](items []T) []T`. Return each distinct value once, in first-seen order. Keep the input unchanged. Return a non-nil empty slice for no items. Both integers and strings are valid keys.

## Concept

A map needs a key type that supports equality. `comparable` gives a type parameter that guarantee. A `map[T]bool` can record which values have already appeared. Build the output during the input loop to keep its order.

## Hints

1. Check whether each value has been seen before appending it.
2. Update the map after accepting a new key.

## Starter: guided

```diff
-            seen[item] = true
+            // What must a later copy find in the map?
+            seen[item] = false
```

## Starter: standard

```go
package main

func unique[T comparable](items []T) []T {
    return []T{}
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Keep distinct numeric keys", unique([]int{7,2,9}), []int{7,2,9})
expect("Repeat after a gap", unique([]string{"E","S","E"}), []string{"E","S"})
```

## Hidden checks

```go
input := []int{0,0,-1,0,-1,2}
expect("Zero and negative keys", unique(input), []int{0,-1,2})
expect("The source remains in order", input, []int{0,0,-1,0,-1,2})
expect("Typed empty input", unique([]string{}), []string{})
```

## Solution

```go
package main

func unique[T comparable](items []T) []T {
    seen := make(map[T]bool)
    result := make([]T, 0)
    for _, item := range items {
        if !seen[item] {
            result = append(result, item)
            seen[item] = true
        }
    }
    return result
}
```

## Restored

The shift queue shows each distinct signal once in the order it arrived.
