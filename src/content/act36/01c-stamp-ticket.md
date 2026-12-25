---
id: go-stamp-ticket
kind: code
language: go
title: Print a padded crate tag
system: Hoist console
symbol: instrument
scene: tests
skills: go-values
---

## Briefing

A scanner sorts the tag for crate 10 ahead of crate 2. Uniform digit widths will keep this shipment in order.

## Objective

Return a tag from `func tag(bay string, number int) string`. Keep the bay exactly as supplied, then a hyphen and the nonnegative number padded on the left with zeros to at least three digits. For example, `tag("E", 4)` returns `"E-004"`. Keep every digit of a longer number.

## Concept

The `fmt` package includes `Sprintf`. It formats a string and returns it. A placeholder consumes one value from left to right. `%s` inserts a string, `%d` inserts a decimal integer, and `%02d` pads a number to a minimum width of two. Code lessons supply the caller. You supply the package, imports and requested functions.

The real Go compiler refuses to build a file with an unused import or an unused local variable. Outpost's runner doesn't report either one, so remove them yourself.

## Hints

1. Count the digits in the number part of `E-004`.
2. Try a width of three on the decimal placeholder.

## Starter: guided

```diff
-    return fmt.Sprintf("%s-%03d", bay, number)
+    // Which numbers need leading zeros?
+    return fmt.Sprintf("%s-%d", bay, number)
```

## Starter: standard

```go
package main

import "fmt"

func tag(bay string, number int) string {
    return fmt.Sprint(bay, number)
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Three digits already", tag("A", 120), "A-120")
expect("One digit needs two zeros", tag("E", 4), "E-004")
```

## Hidden checks

```go
expect("Zero has its own tag", tag("bay 2", 0), "bay 2-000")
expect("Large numbers stay intact", tag("S", 2017), "S-2017")
```

## Solution

```go
package main

import "fmt"

func tag(bay string, number int) string {
    return fmt.Sprintf("%s-%03d", bay, number)
}
```

## Restored

The scanner now orders the tags from 001 through 120.
