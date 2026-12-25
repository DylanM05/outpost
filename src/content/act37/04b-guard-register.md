---
id: go-guard-register
kind: code
language: go
title: Protect a shared ticket counter
system: Crew register
symbol: instrument
scene: tests
skills: go-sync
---

## Briefing

Two radio crews issue tickets from one register. Reading the next number and recording it must be a single protected operation.

## Objective

Keep the provided `Register` fields. Write `func (r *Register) Issue(n int) int`. For positive `n`, add it to the running total and return the new total. Other requests return the current total unchanged. Protect the read and update with `r.mu`, including on early returns. Simultaneous callers must never lose tickets. Use the zero value of Register without initialization.

## Concept

`sync.Mutex` allows one goroutine at a time to enter a critical section. Use a pointer receiver so every caller reaches the same mutex. After `r.mu.Lock()` succeeds, schedule `defer r.mu.Unlock()` before any possible return. A mutex should never be copied after its first use.

## Hints

1. Try a negative request after the first successful issue.
2. Keep the early return and the update inside the same lock.

## Starter: guided

```diff
-    if n <= 0 {
+    // Which requests could move the ticket counter backward?
+    if n == 0 {
```

## Starter: standard

```go
package main

import "sync"

type Register struct {
    mu sync.Mutex
    total int
}

func (r *Register) Issue(n int) int {
    return 0
}
```

## Starter: challenge

```go
package main

import "sync"

type Register struct {
    mu sync.Mutex
    total int
}
```

## Checks

```go
r := &Register{}
expect("First request", r.Issue(3), 3)
expect("Negative requests leave the total unchanged", r.Issue(-2), 3)
expect("Separate registers have separate totals", (&Register{}).Issue(1), 1)
```

## Hidden checks

```go
r := &Register{}
done := make(chan int, 8)
for n := 0; n < 8; n++ {
    go func() { done <- r.Issue(2) }()
}
seen := make(map[int]bool)
for i := 0; i < 8; i++ {
    v := <-done
    seen[v] = true
}
expect("Every caller receives a distinct total", len(seen), 8)
expect("All 16 tickets are present", r.Issue(0), 16)

{
    held := &Register{}
    held.mu.Lock()
    done := make(chan bool, 1)
    go func() { held.Issue(1); done <- true }()
    for i := 0; i < 50; i++ {
        turn := make(chan bool)
        go func() { turn <- true }()
        <-turn
    }
    expect("Issue waits while another crew holds the lock", len(done), 0)
    held.mu.Unlock()
    <-done
}
```

## Solution

```go
package main

import "sync"

type Register struct {
    mu sync.Mutex
    total int
}

func (r *Register) Issue(n int) int {
    r.mu.Lock()
    defer r.mu.Unlock()
    if n <= 0 {
        return r.total
    }
    r.total += n
    return r.total
}
```

## Restored

Each station sees a distinct serial total when tickets are issued together.
