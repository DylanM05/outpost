---
id: go-first-shift
kind: predict
language: go
title: Read the lift counter
system: Hoist console
symbol: instrument
scene: console
skills: go-values, reading-code
---

## Briefing

The night crew reset the counter. Two handlers disagree about whether the crate still on the platform counts as a full trip.

## Objective

Follow `trips` from its starting value through the capacity calculation. Type each line exactly as it prints.

## Concept

Every Go file names its package. An executable starts in `func main()` inside `package main`. The import makes `fmt.Println` available. Each call prints its arguments separated by spaces, then starts a new line.

Inside a function, `:=` declares a variable and infers its type. A declared `int` without an initial value starts at zero. The division of two positive integers discards the fraction. The remainder operator `%` counts what did not fit. For example, `11 / 4` gives 2 and `11 % 4` gives 3.

## Hints

1. Track the value of `trips` before the first delivery.
2. A trip takes exactly three crates. Count complete groups of three, then the leftovers.

## Program

```go
package main

import "fmt"

func main() {
    const capacity = 3
    waiting := 8
    var trips int
    fmt.Println(trips, waiting)
    trips = waiting / capacity
    fmt.Println(trips, waiting % capacity)
}
```

## Output

```text
0 8
2 2
```

## Restored

Two full trips appear on the log. Two crates remain on the platform.
