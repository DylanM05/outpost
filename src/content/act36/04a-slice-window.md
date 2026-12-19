---
id: go-slice-window
kind: predict
language: go
title: Trace the shared platform list
system: Sorting platform
symbol: equipment
scene: console
skills: go-collections, reading-code
---

## Briefing

The dispatcher edited a two-entry window of the manifest. The master list changed too. Work out which entries the night crew will see.

## Objective

Sketch the array, its copy and the slice. Which values change through the window? Type each line exactly as it prints.

## Concept

An array such as `[4]int` has a fixed length. A slice is a view into an array. In `a[1:3]`, index 1 is included and index 3 is excluded. Assigning through the view changes the backing array. By contrast, assigning an array value to another variable copies the array.

## Hints

1. Index zero in the window refers to index one in the array.
2. The snapshot was copied before the edit.

## Program

```go
package main

import "fmt"

func main() {
    list := [4]int{2, 4, 6, 8}
    snapshot := list
    window := list[1:3]
    window[0] = 9
    fmt.Println(len(window), window[1])
    fmt.Println(snapshot[1], list[1])
}
```

## Output

```text
2 6
4 9
```

## Restored

The audit team knows which list still holds the original values.
