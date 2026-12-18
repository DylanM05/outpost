---
id: go-drain-feed
kind: code
language: go
title: Drain the sensor feed
system: Pipe junction
symbol: equipment
scene: tests
skills: go-channels
---

## Briefing

Some radios report below-zero temperatures. The old collector treats a zero as an end marker and misses readings after it.

## Objective

Write `func collect(in <-chan int) []int`. Read until the sender closes the channel. Return all readings, in order, including zero and negative temperatures. For an empty closed channel, return a non-nil empty slice. The sender will always close the channel.

## Concept

The arrow before `chan` makes a parameter receive-only. A loop such as `for v := range in` waits for new values and exits after the channel closes and its buffer drains. Testing `len(in)` alone can lose later arrivals on a live channel.

## Hints

1. Let the channel communicate the end of the feed.
2. Each loop iteration delivers a valid value regardless of its sign.

## Starter: guided

```diff
-        readings = append(readings, v)
+        // Which event actually ends the stream?
+        if v != 0 { readings = append(readings, v) }
```

## Starter: standard

```go
package main

func collect(in <-chan int) []int {
    return []int{}
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
ch := make(chan int, 3)
ch <- 5
ch <- 0
ch <- -4
close(ch)
expect("Zero is a real sample", collect(ch), []int{5,0,-4})
empty := make(chan int)
close(empty)
expect("A closed feed with no readings", collect(empty), []int{})
```

## Hidden checks

```go
ch := make(chan int)
go func() {
    ch <- -7
    ch <- -7
    close(ch)
}()
expect("Receive on an unbuffered channel", collect(ch), []int{-7,-7})
```

## Solution

```go
package main

func collect(in <-chan int) []int {
    readings := make([]int, 0)
    for v := range in {
        readings = append(readings, v)
    }
    return readings
}
```

## Restored

Every reading reaches the archive, including midnight’s zero.
