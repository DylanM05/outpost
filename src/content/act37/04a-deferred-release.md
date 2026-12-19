---
id: go-deferred-release
kind: predict
language: go
title: Trace the cleanup order
system: Crew register
symbol: instrument
scene: console
skills: go-sync, reading-code
---

## Briefing

The end-of-shift log lists a locked door, a printed receipt and two cleanup jobs. Reconstruct the order before changing the lock code.

## Objective

Note each argument when its call is deferred. In what order do the calls run? Type each line exactly as it prints.

## Concept

A deferred call runs as its surrounding function returns. Its arguments are evaluated when `defer` runs. If several calls are deferred, the last one scheduled runs first. This is useful for releasing a lock even if a function takes an early return.

## Hints

1. Which cabinet number is copied before `n` changes?
2. The ordinary print finishes before either cleanup.

## Program

```go
package main

import "fmt"

func main() {
    n := 4
    cabinet := n
    defer fmt.Println("unlock", cabinet)
    n++
    defer fmt.Println("close", n)
    fmt.Println("receipt", n)
}
```

## Output

```text
receipt 5
close 5
unlock 4
```

## Restored

The receipt prints before the file closes and the original cabinet unlocks.
