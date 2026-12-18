---
id: go-generic-end
kind: code
language: go
title: Return the latest value of any type
system: Filter bench
symbol: controller
scene: tests
skills: go-generics
---

## Briefing

The latest sensor reading is an integer and the latest callsign is text. Both displays need the same final-element lookup.

## Objective

Implement `func latest[T any](items []T) (T, bool)`. Return the last value and true when the slice has elements. For an empty or nil slice return the zero value of `T` and false. Both integers and strings must work.

## Concept

A type parameter in brackets lets one function operate on many types. The constraint `any` permits all types. A variable declared as `var zero T` holds the correct zero value for the type chosen by each caller. `latest([]int{3})` lets Go infer T, while `latest[int](nil)` supplies it explicitly.

## Hints

1. Handle the empty case before indexing.
2. The last valid index is one less than the length.

## Starter: guided

```diff
-    return items[len(items)-1], true
+    // Which position changes as more reports arrive?
+    return items[0], true
```

## Starter: standard

```go
package main

func latest[T any](items []T) (T, bool) {
    var zero T
    return zero, false
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
n, ok := latest([]int{3})
expect("One measurement", ok && n == 3, true)
name, found := latest([]string{"north", "pass"})
expect("Latest callsign", name, "pass")
expect("A name was found", found, true)
```

## Hidden checks

```go
value, found := latest([]string{})
expect("Zero value for empty text", !found && value == "", true)
n, ok := latest[int](nil)
expect("No measurements", n == 0 && !ok, true)
b, yes := latest([]bool{true,false})
expect("False is a legitimate reading", !b && yes, true)
```

## Solution

```go
package main

func latest[T any](items []T) (T, bool) {
    if len(items) == 0 {
        var zero T
        return zero, false
    }
    return items[len(items)-1], true
}
```

## Restored

The two displays now use one lookup for the most recent value.
