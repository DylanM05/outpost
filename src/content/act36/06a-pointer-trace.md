---
id: go-pointer-trace
kind: predict
language: go
title: Follow a change through a pointer
system: Brake controls
symbol: equipment
scene: console
skills: go-pointers, reading-code
---

## Briefing

A mechanic adjusted the brake setting on a spare copy of the register. Find the operation that actually changes the console.

## Objective

Follow the copied weight and the weight reached through the pointer. Type each line exactly as it prints.

## Concept

`&n` takes the address of variable `n`. A parameter of type `*int` can hold that address. In an expression, `*p` follows a pointer to its value. Writing to `*p` updates the original variable. Assigning an integer to another integer variable makes a separate copy.

## Hints

1. The assignment to `copyKG` happens before either change.
2. The pointer sent to `trim` points to `kg`.

## Program

```go
package main

import "fmt"

func trim(p *int) {
    *p = *p - 2
}

func main() {
    kg := 12
    copyKG := kg
    copyKG++
    trim(&kg)
    fmt.Println(kg, copyKG)
}
```

## Output

```text
10 13
```

## Restored

The mechanic identifies the live register and labels the spare.
