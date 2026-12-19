---
id: tide-scan
kind: predict
language: go
title: Read the shore console
system: Survey prompt
symbol: controller
scene: console
skills: go-repl, reading-code
---

## Briefing

The tide pool team wants an interactive field guide that runs in a terminal. Trace the first prototype as it reads a short notebook.

## Objective

Follow each input line through the scanner. Which lines produce a command count? Type each line exactly as it prints.

## Concept

A read–evaluate–print loop, or REPL, repeats three operations. Read one command, decide what to do and print a result. In Go, `bufio.NewScanner` reads lines from an io.Reader. Each successful `Scan()` makes the next line available through `Text()` without the line ending. This example uses a string in place of the keyboard. To try the project locally later, create an empty directory and run `go mod init shore` there.

## Hints

1. Empty lines still reach the loop. Fields returns no words for them.
2. A break ends the loop before the next line can be processed.

## Program

```go
package main

import (
    "bufio"
    "fmt"
    "strings"
)

func main() {
    input := strings.NewReader("  list  \n\n inspect   snail\nquit\nnext\n")
    s := bufio.NewScanner(input)
    for s.Scan() {
        words := strings.Fields(s.Text())
        if len(words) == 0 {
            continue
        }
        if words[0] == "quit" {
            break
        }
        fmt.Println(words[0], len(words)-1)
    }
}
```

## Output

```text
list 0
inspect 1
```

## Restored

The console can distinguish a command from its arguments.
