---
id: go-allocate-space
kind: code
language: go
title: Reserve the available seats
system: Ticket desk
symbol: controller
scene: tests
skills: go-functions
---

## Briefing

The station printer produces two tickets for each waiting group. One goes to the lift and one stays in the queue.

## Objective

Write `func allocate(waiting, seats int) (int, int)`. Return the number boarding now and the number still waiting, in that order. Both inputs are nonnegative. For example, 7 people and 3 seats gives `3, 4`.

## Concept

A pair lets the caller keep two related numbers together. Decide how many can board first. Subtract that number from the original group to account for everybody. Go 1.21 and later have a built-in `min`, but Outpost's runner doesn't, so use an `if` here. Go can also name results, but explicit return expressions make the order easy to read.

## Hints

1. The two answers must add up to `waiting`.
2. What happens when the queue is shorter than the available seats?

## Starter: guided

```diff
-        boarding = waiting
+        // Can an empty seat turn into a passenger?
+        boarding = seats
```

## Starter: standard

```go
package main

func allocate(waiting, seats int) (int, int) {
    return 0, waiting
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
a, b := allocate(7, 3)
expect("Four people wait for the next car", []int{a,b}, []int{3,4})
c, d := allocate(2, 5)
expect("Spare seats stay empty", []int{c,d}, []int{2,0})
```

## Hidden checks

```go
a, b := allocate(0, 5)
expect("Empty queue", []int{a,b}, []int{0,0})
c, d := allocate(3, 0)
expect("No seats", []int{c,d}, []int{0,3})
```

## Solution

```go
package main

func allocate(waiting, seats int) (int, int) {
    boarding := seats
    if waiting < seats {
        boarding = waiting
    }
    return boarding, waiting - boarding
}
```

## Restored

The next car gets a ticket for exactly the people left behind.
