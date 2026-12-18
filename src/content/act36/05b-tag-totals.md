---
id: go-tag-totals
kind: code
language: go
title: Count repeat scans by tag
system: Tag reader
symbol: controller
scene: tests
skills: go-collections
---

## Briefing

The night crew needs to know how many times each label went past the reader. Blank frames come from the gap between crates.

## Objective

Write `func counts(tags []string) map[string]int`. Count each tag exactly as written, ignoring only the empty string. Uppercase and lowercase tags are distinct. Return a non-nil empty map for no tags. For `[]string{"A","B","A"}` return `map[string]int{"A":2,"B":1}`.

## Concept

Initialize a writable map with `make(map[string]int)`. A lookup for a new string gives zero. Incrementing the entry adds one to the old count and writes it back. The order of a Go map is unspecified, so use the input slice to decide which entry to process next.

## Hints

1. Check for a blank tag before updating the map.
2. What changes between the first and second time you see A?

## Starter: guided

```diff
-            seen[tag]++
+            // What happened to the previous count?
+            seen[tag] = 1
```

## Starter: standard

```go
package main

func counts(tags []string) map[string]int {
    seen := make(map[string]int)
    return seen
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Ignore the gap", counts([]string{"E","","N"}), map[string]int{"E":1,"N":1})
expect("Two scans of E", counts([]string{"E","E"}), map[string]int{"E":2})
```

## Hidden checks

```go
expect("No scans yet", counts(nil), map[string]int{})
expect("Case and spaces matter", counts([]string{"e","E","e"," "}), map[string]int{"e":2,"E":1," ":1})
```

## Solution

```go
package main

func counts(tags []string) map[string]int {
    seen := make(map[string]int)
    for _, tag := range tags {
        if tag != "" {
            seen[tag]++
        }
    }
    return seen
}
```

## Restored

The crew can identify a looping scanner by its repeated tags.
