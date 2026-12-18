---
id: go-known-cargo
kind: code
language: go
title: Find the first registered crate
system: Tag reader
symbol: controller
scene: tests
skills: go-collections
---

## Briefing

The belt must stop at the first registered tag, including a registered empty container. The scanner currently rolls right past those.

## Objective

Write `func firstKnown(tags []string, weights map[string]int) (string, int, bool)`. Search the slice from the beginning. Return the first tag present in the map, its weight and true. If no tag matches, return `"", 0, false`. A zero-weight entry is a match.

## Concept

A map answers a membership question. The slice holds the order. Loop through the slice and use `weight, found := weights[tag]` to keep these two responsibilities separate. Returning from inside the loop preserves the first match.

## Hints

1. Search the tags in arrival order.
2. Which of the two map results answers the membership question?

## Starter: guided

```diff
-        if found {
+        // Can a weight of zero still belong to a registered tag?
+        if found && weight != 0 {
```

## Starter: standard

```go
package main

func firstKnown(tags []string, weights map[string]int) (string, int, bool) {
    return "", 0, false
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
weights := map[string]int{"A":0, "B":2}
tag, weight, ok := firstKnown([]string{"X","B"}, weights)
expect("Skip unknown tags", tag == "B" && weight == 2 && ok, true)
empty, _, _ := firstKnown([]string{"A","B"}, weights)
expect("Stop at the empty registered crate", empty, "A")
```

## Hidden checks

```go
tag, weight, ok := firstKnown([]string{"Z"}, nil)
expect("Missing tag", tag == "" && weight == 0 && !ok, true)
a, b, c := firstKnown([]string{"i","j"}, map[string]int{"i":0,"j":1})
expect("Zero is a known weight", a == "i" && b == 0 && c, true)
_, _, found := firstKnown(nil, map[string]int{"i":5})
expect("An empty belt finds nothing", found, false)
```

## Solution

```go
package main

func firstKnown(tags []string, weights map[string]int) (string, int, bool) {
    for _, tag := range tags {
        weight, found := weights[tag]
        if found {
            return tag, weight, true
        }
    }
    return "", 0, false
}
```

## Restored

Empty return containers stop at the gate for inspection.
