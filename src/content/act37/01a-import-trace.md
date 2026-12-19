---
id: go-import-trace
kind: predict
language: go
title: Follow an imported signal
system: Signal library
symbol: instrument
scene: console
skills: go-packages, reading-code
---

## Briefing

The summit and valley radios need to agree on units. A shared package holds the conversion so both crews can read the same source.

## Objective

Evaluate each call to `signal.Ticks` before applying any arithmetic in `main`. Type each line exactly as it prints.

## Concept

A package groups Go files in a directory. A module can contain many packages. For a local module named `ridge` with a package in the `signal` subdirectory, the import path is `"ridge/signal"`. Use the package name and a dot to reach an exported name, which begins with a capital letter. Lowercase names stay inside the package.

Read the two files in the editor. The first belongs to `signal` and the second to `main`. The runner provides the import locally.

## Setup

```go
package signal

const perSecond = 4

func Ticks(seconds int) int {
    return seconds * perSecond
}
```

## Hints

1. Trace the conversion inside `Ticks`.
2. The second print adds one tick after the conversion.

## Program

```go
package main

import (
    "fmt"
    "ridge/signal"
)

func main() {
    fmt.Println(signal.Ticks(2))
    fmt.Println(signal.Ticks(3) + 1)
}
```

## Output

```text
8
13
```

## Restored

Both operators now agree on how many ticks fit in a second.
