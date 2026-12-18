---
id: go-radio-package
kind: code
language: go
title: Use the shared radio calibration
system: Signal library
symbol: instrument
scene: tests
skills: go-packages
---

## Briefing

The radio crew replaced the oscillator overnight. The calibration library already knows the new frequency. The dispatch console still uses a fixed multiplier.

## Objective

Open the provided Go package above the editor. Import `"ridge/clock"` with the alias `radio`. Write `func readyAt(start, seconds int) int`. Add the delay in ticks from `radio.Delay(seconds)` to the starting tick. Inputs are nonnegative. For example, starting at 10 and waiting 2 seconds gives tick 22.

Call `radio.Delay` for each conversion so the console follows the library calibration.

## Concept

A package path identifies what to load. An import alias controls how you refer to that package in this file. For instance, `import units "ridge/clock"` makes `units.Delay(2)` available. The package stays responsible for the conversion. The caller is responsible for adding the delay to the correct starting point.

## Setup

```go
package clock

const rate = 6
var Calls int

func Delay(seconds int) int {
    Calls++
    return rate * seconds
}
```

## Hints

1. The starting tick has already been converted.
2. Call `radio.Delay` on just the duration.

## Starter: guided

```diff
-    return start + radio.Delay(seconds)
+    // Are both inputs measured in seconds?
+    return radio.Delay(start + seconds)
```

## Starter: standard

```go
package main

import radio "ridge/clock"

func readyAt(start, seconds int) int {
    return radio.Delay(seconds)
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Starting at tick zero", readyAt(0, 3), 18)
expect("Carry forward the starting tick", readyAt(10, 2), 22)
```

## Hidden checks

```go
before := radio.Calls
expect("A later dispatch", readyAt(34, 5), 64)
expect("Use the shared conversion", radio.Calls > before, true)
expect("No delay", readyAt(29, 0), 29)
```

## Solution

```go
package main

import radio "ridge/clock"

func readyAt(start, seconds int) int {
    return start + radio.Delay(seconds)
}
```

## Restored

The dispatcher sees the same departure time as the radio crew.
