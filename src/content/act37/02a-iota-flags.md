---
id: go-iota-flags
kind: predict
language: go
title: Decode the relay flags
system: Traffic flags
symbol: controller
scene: console
skills: go-states, reading-code
---

## Briefing

The new radio transmits one integer containing several flags. Read the bit assignments before interpreting the first packet.

## Objective

Write each flag as a bit, then work out the numbers printed by the bit operations. Type each line exactly as it prints.

## Concept

Inside a const block, `iota` starts at zero and advances for each constant specification. A repeated expression can be omitted. Shifting 1 left by those positions creates distinct bits. Combine flags with `|`. Test a flag by comparing the result of `&` with zero.

## Hints

1. The first three powers of two are 1, 2 and 4.
2. Which of the named bits occur in the combined value?

## Program

```go
package main

import "fmt"

type Flag uint8

const (
    Ready Flag = 1 << iota
    Busy
    Alarm
)

func main() {
    state := Ready | Alarm
    fmt.Println(state)
    fmt.Println(state & Busy != 0, state & Alarm != 0)
}
```

## Output

```text
5
false true
```

## Restored

A single packet now reveals both the ready light and the alarm.
