---
id: go-wait-crews
kind: code
language: go
title: Wait for every crew report
system: Crew register
symbol: instrument
scene: tests
skills: go-sync
---

## Briefing

Workers process separate batches in parallel. The shift report must remain in the original batch order even if the last job finishes first.

## Objective

Implement `func process(values []int, work func(int) int) []int`. Start one goroutine per value, call `work` exactly once on each, and return the results in input order. Wait for all workers. Leave the original values untouched. Return an initialized empty slice when there is no work.

## Concept

A `sync.WaitGroup` counts outstanding jobs. Add to the count before starting a worker. Each worker calls `Done` once on exit. After launch, `Wait` blocks until the count is zero. Allocate output once and give each worker its own index. Pass the index as a function parameter so each worker keeps its own copy. Since Go 1.22, each pass of the loop has its own `i`. In older Go and in Outpost's runner, all passes share one `i`, so a worker that reads it directly can see a later value.

## Hints

1. Use `make([]int, len(values))` to allocate distinct slots.
2. Register each job before launching it, and defer `Done` in the worker.
3. Wait after the launch loop so jobs can overlap.

## Starter: guided

```diff
-            result[index] = work(values[index])
+            // Which result slot belongs to the original job?
+            result[len(values)-1-index] = work(values[index])
```

## Starter: standard

```go
package main

func process(values []int, work func(int) int) []int {
    return []int{}
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
twice := func(v int) int { return v*2 }
expect("One job", process([]int{4}, twice), []int{8})
expect("Maintain submission order", process([]int{8,2,5}, twice), []int{16,4,10})
```

## Hidden checks

```go
input := []int{2,4,6}
started := make(chan int, 3)
gate := make(chan bool)
go func() {
    for i := 0; i < 3; i++ { <-started }
    close(gate)
}()
work := func(n int) int { started <- n; <-gate; return n-1 }
expect("All workers start before any can finish", process(input, work), []int{1,3,5})
expect("Each job runs once", len(started), 0)
expect("Inputs stay untouched", input, []int{2,4,6})
expect("No jobs", process(nil, work), []int{})
```

## Solution

```go
package main

import "sync"

func process(values []int, work func(int) int) []int {
    result := make([]int, len(values))
    var group sync.WaitGroup
    for i := range values {
        group.Add(1)
        go func(index int) {
            defer group.Done()
            result[index] = work(values[index])
        }(i)
    }
    group.Wait()
    return result
}
```

## Restored

Every crew finishes before the shift sheet goes to print.
