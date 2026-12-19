---
id: go-missing-label
kind: predict
language: go
title: Tell a missing tag from a zero reading
system: Tag reader
symbol: controller
scene: console
skills: go-collections, reading-code
---

## Briefing

Two scanner rows both show zero kilograms. One belongs to an empty crate. The other belongs to a tag nobody has registered.

## Objective

Compare the value and the presence flag for a zero weight and a missing label. Type each line exactly as it prints.

## Concept

A `map[string]int` associates text keys with integer values. Reading a missing key returns the value type’s zero value. In `v, ok := weights[id]`, the second result says whether the key exists. Reading alone leaves the size of the map unchanged.

## Hints

1. Look at which keys appear inside the literal.
2. Only an assignment or deletion can change the number of entries here.

## Program

```go
package main

import "fmt"

func main() {
    weights := map[string]int{"E": 0, "N": 5}
    east, known := weights["E"]
    fmt.Println(east, known)
    west, known := weights["W"]
    fmt.Println(west, known, len(weights))
}
```

## Output

```text
0 true
0 false 2
```

## Restored

The scanner now distinguishes empty crates from missing labels.
