---
id: go-relay-stage
kind: code
language: go
title: Start an asynchronous relay
system: Pipe junction
symbol: equipment
scene: tests
skills: go-channels
---

## Briefing

An upstream sensor waits for a receiver before sending. The display wants an output channel immediately. A synchronous relay would leave both sides waiting.

## Objective

Write `func relay(in <-chan int, offset int) <-chan int`. Return an output channel immediately. Start a goroutine that adds `offset` to each input in order, sends the result and closes the output once the input is exhausted. Never close the caller’s input. The sender eventually closes it.

## Concept

A goroutine lets the function return while a separate task waits for data. Start one by calling `go func() { ... }()`. The sending side owns closure. A deferred `close(out)` inside the goroutine runs on its return. Deferring it in the outer function could close the output before the first send.

## Hints

1. Create the output before starting the worker.
2. A send can block until the caller starts receiving, so send inside the worker.
3. Use range to drain the input, then let the sender close the output.

## Starter: guided

```diff
-            out <- value + offset
+            // Which direction should a positive calibration move the reading?
+            out <- value - offset
```

## Starter: standard

```go
package main

func relay(in <-chan int, offset int) <-chan int {
    out := make(chan int)
    close(out)
    return out
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
unchanged := make(chan int, 1)
unchanged <- 7
close(unchanged)
expect("No offset preserves the input", <-relay(unchanged, 0), 7)
in := make(chan int, 2)
in <- 5
in <- 9
close(in)
samples := []int{}
for n := range relay(in, 2) { samples = append(samples, n) }
expect("Both readings receive the correction", samples, []int{7,11})
```

## Hidden checks

```go
live := make(chan int)
out := relay(live, -4)
go func() { live <- 1; close(live) }()
v, ok := <-out
expect("Return before the first send", v == -3 && ok, true)
_, more := <-out
expect("Close after draining", more, false)
empty := make(chan int)
close(empty)
count := 0
for range relay(empty, 3) { count++ }
expect("Close an empty output", count, 0)
```

## Solution

```go
package main

func relay(in <-chan int, offset int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for value := range in {
            out <- value + offset
        }
    }()
    return out
}
```

## Restored

The relay connects the sensor and the display before the first packet arrives.
