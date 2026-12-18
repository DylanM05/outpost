---
id: go-live-poll
kind: code
language: go
title: Poll without blocking
system: Pipe junction
symbol: equipment
scene: tests
skills: go-channels
---

## Briefing

A receiver must refresh a clock even on a quiet frequency. Waiting for a reading would freeze the display.

## Objective

Implement `func poll(ch <-chan int) (int, string)`. Consume at most one reading. Return its value and `"data"` if available. For a closed, drained channel return `0, "closed"`. When a receive would block, including on a nil channel, immediately return `0, "idle"`.

## Concept

A `select` waits for a communication case. A `default` branch runs immediately if none is ready. A closed channel is ready, so use the second receive result inside its case to distinguish closure. A nil channel can never become ready.

## Hints

1. Put the one receive in a select case.
2. Can the default branch run when a channel is closed?

## Starter: guided

```diff
-            return 0, "closed"
+            // The receive completed. What does a false status mean?
+            return 0, "idle"
```

## Starter: standard

```go
package main

func poll(ch <-chan int) (int, string) {
    return 0, "idle"
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
ch := make(chan int, 1)
_, quiet := poll(ch)
expect("An empty open channel is quiet", quiet, "idle")
ch <- 9
n, status := poll(ch)
expect("Take a pending sample", n == 9 && status == "data", true)
close(ch)
_, last := poll(ch)
expect("An ended feed is distinct from a quiet feed", last, "closed")
```

## Hidden checks

```go
n, state := poll(nil)
expect("A nil channel must not block the display", n == 0 && state == "idle", true)
ch := make(chan int, 2)
ch <- 0
ch <- 12
close(ch)
a, s := poll(ch)
expect("Drain a real zero before reporting closure", a == 0 && s == "data" && len(ch) == 1, true)
b, t := poll(ch)
expect("Consume exactly one reading per call", b == 12 && t == "data", true)
```

## Solution

```go
package main

func poll(ch <-chan int) (int, string) {
    select {
    case n, ok := <-ch:
        if !ok {
            return 0, "closed"
        }
        return n, "data"
    default:
        return 0, "idle"
    }
}
```

## Restored

The screen refreshes between transmissions and flags disconnected stations.
