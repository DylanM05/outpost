---
id: go-drain-channel
kind: predict
language: go
title: Read the final channel value
system: Pipe junction
symbol: equipment
scene: console
skills: go-channels, reading-code
---

## Briefing

The radio loop has stopped transmitting. A receiver still sees a zero. Check whether it came from the sender or from reading a drained channel.

## Objective

Track both the value and the receive flag as the closed channel drains. Type each line exactly as it prints.

## Concept

`make(chan int, 2)` creates a channel with two buffer slots. `ch <- n` sends a value. `v, ok := <-ch` receives one. Closing a channel prevents further sends but preserves buffered entries. An empty closed channel returns the zero value with `ok` false.

The loop in this program has three parts. `for i := 0; i < 3; i++` starts `i` at 0, repeats while `i` is below 3 and adds 1 after each pass.

## Hints

1. Count the values placed in the channel before close.
2. A zero sent by the producer still arrives with a true status.

## Program

```go
package main

import "fmt"

func main() {
    ch := make(chan int, 2)
    ch <- 7
    ch <- 0
    close(ch)
    for i := 0; i < 3; i++ {
        n, ok := <-ch
        fmt.Println(n, ok)
    }
}
```

## Output

```text
7 true
0 true
0 false
```

## Restored

The receiver keeps the last genuine zero and drops the empty read.
