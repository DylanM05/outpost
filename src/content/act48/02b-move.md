---
id: tide-move
kind: code
language: go
title: Navigate the shoreline
system: Pool directory
symbol: instrument
scene: tests
skills: go-guide
---

## Briefing

A ranger pressed prev on the first page and the guide requested site zero. Put boundaries around navigation.

## Objective

Implement `destination(current, total int, verb string) int`. The current page is in 1 through total. Return the next page for next or the previous page for prev, staying put at either boundary. All other verbs leave the page unchanged. Do not fetch anything.

## Concept

Keep the decision about where to go separate from loading a page. The caller can attempt the load first and move only when it succeeds. Comparing the current page with each boundary before arithmetic also handles a one-page survey.

## Hints

1. Both commands move by one.
2. Which current page is the last one allowed to move forward?

## Starter: guided

```diff
-    if verb == "next" && current < total {
+    // Can we move past the final page?
+    if verb == "next" && current <= total {
```

## Starter: standard

```go
package main

func destination(current, total int, verb string) int {
    return current
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Forward", destination(1,3,"next"), 2)
expect("Final site", destination(3,3,"next"), 3)
expect("Back", destination(2,3,"prev"), 1)
```

## Hidden checks

```go
expect("Single site", destination(1,1,"prev"), 1)
expect("Non-navigation", destination(2,4,"list"), 2)
expect("First site", destination(1,5,"prev"), 1)
```

## Solution

```go
package main

func destination(current, total int, verb string) int {
    if verb == "next" && current < total {
        return current + 1
    }
    if verb == "prev" && current > 1 {
        return current - 1
    }
    return current
}
```

## Restored

The guide stays within the surveyed stretch of coastline.
