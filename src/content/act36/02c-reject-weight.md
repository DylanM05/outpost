---
id: go-reject-weight
kind: code
language: go
title: Reject a faulty scale reading
system: Ticket desk
symbol: controller
scene: tests
skills: go-functions
---

## Briefing

The scale sometimes sends a negative weight after a power cut. Zero is a legitimate reading from an empty platform.

## Objective

Implement `func net(gross, tare int) (int, error)`. Reject negative inputs and any gross weight below the empty container weight (tare). On failure return zero and a non-nil error. Otherwise return the difference and `nil`. The error wording is your choice.

## Concept

The operator `||` means “or”: `a < 0 || b < 0` is true if either comparison is. Go functions often return an ordinary value followed by an `error`. `errors.New("bad reading")` creates an error. A caller can use `kg, err := net(18, 5)` and test `err != nil` before trusting the weight. Reporting failure separately leaves the full number range available for valid results.

## Hints

1. Which invalid inputs can still have a positive difference?
2. Check both signs as well as the relative sizes.

## Starter: guided

```diff
-    if gross < 0 || tare < 0 || gross < tare {
+    // Can subtracting a negative tare manufacture extra cargo?
+    if gross < 0 || gross < tare {
```

## Starter: standard

```go
package main

func net(gross, tare int) (int, error) {
    return 0, nil
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
n, err := net(18, 5)
expect("Remove the weight of the box", n == 13 && err == nil, true)
_, bad := net(5, -2)
expect("Reject a negative tare", bad != nil, true)
_, short := net(2, 5)
expect("Reject a negative net weight", short != nil, true)
```

## Hidden checks

```go
n, err := net(4, 4)
expect("An empty box is valid", n == 0 && err == nil, true)
m, bad := net(-2, -3)
expect("Both negatives return zero and an error", m == 0 && bad != nil, true)
k, e := net(4, 9)
expect("An invalid result carries no weight", k == 0 && e != nil, true)

z, zeroErr := net(0, 0)
expect("An empty platform reads zero", z == 0 && zeroErr == nil, true)
g, noTare := net(6, 0)
expect("Cargo without a container", g == 6 && noTare == nil, true)
```

## Solution

```go
package main

import "errors"

func net(gross, tare int) (int, error) {
    if gross < 0 || tare < 0 || gross < tare {
        return 0, errors.New("invalid scale reading")
    }
    return gross - tare, nil
}
```

## Restored

The ticket desk pauses on a faulty reading and still accepts an empty box.
