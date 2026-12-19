---
id: go-split-tickets
kind: predict
language: go
title: Trace two return values
system: Ticket desk
symbol: controller
scene: console
skills: go-functions, reading-code
---

## Briefing

Ticket rolls contain five strips each. One number tells the operator how many rolls to open, another tells the desk how many loose tickets to hand out.

## Objective

Track the quotient and remainder separately. Which result survives the second call? Type each line exactly as it prints.

## Concept

List multiple result types in parentheses. A caller can bind them in order with `first, second := split(17)`. The blank identifier `_` discards one result. A calculation inside the function uses a copy of the argument.

## Hints

1. The quotient arrives first.
2. The second call discards the quotient.

## Program

```go
package main

import "fmt"

func split(n int) (int, int) {
    return n / 5, n % 5
}

func main() {
    rolls, loose := split(17)
    fmt.Println(rolls, loose)
    _, extra := split(loose + 4)
    fmt.Println(extra)
}
```

## Output

```text
3 2
1
```

## Restored

The desk sends three complete rolls and counts the loose tickets separately.
