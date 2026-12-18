---
id: tide-loop
kind: code
language: go
title: Run the command loop
system: Survey prompt
symbol: controller
scene: tests
skills: go-repl
---

## Briefing

The console should work with a notebook during testing and a real keyboard on the shoreline. Give the same loop both jobs.

## Objective

Implement `run(in io.Reader, out io.Writer, execute func([]string) string) error`. Scan one line at a time using the supplied words function. Skip blanks. Stop immediately on the single word quit. Otherwise call execute once with all tokens and write its result followed by a newline. Return scanner or write errors and nil at a normal end. Print no prompts.

## Concept

Using io.Reader and io.Writer decouples the command loop from a specific terminal. `fmt.Fprintln(out, result)` returns a byte count and an error. When `scanner.Scan()` becomes false, `scanner.Err()` distinguishes end of input from a read failure. A final line does not need a newline to be read.

## Hints

1. Test for blank lines and quit before passing tokens to execute.
2. The quit command ends the session. Skipping only its line would process later commands.

## Starter: guided

```diff
-            return nil
+            // Should the loop keep reading after quit?
+            continue
```

## Starter: standard

```go
package main

import (
    "bufio"
    "fmt"
    "io"
    "strings"
)

func words(line string) []string {
    return strings.Fields(strings.ToLower(line))
}

func run(in io.Reader, out io.Writer, execute func([]string) string) error {
    scanner := bufio.NewScanner(in)
    return scanner.Err()
}
```

## Starter: challenge

```go
package main

import (
    "bufio"
    "fmt"
    "io"
    "strings"
)

func words(line string) []string {
    return strings.Fields(strings.ToLower(line))
}
```

## Checks

```go
echo := func(args []string) string { return strings.Join(args,"|") }
var first strings.Builder
err := run(strings.NewReader(" LIST \n \ninspect   ID"), &first, echo)
expect("Normalize and write",err == nil && first.String() == "list\ninspect|id\n",true)
var last strings.Builder
run(strings.NewReader("list\nQuit\nnext\n"), &last, echo)
expect("Stop at quit",last.String(),"list\n")
```

## Hidden checks

```go
var log strings.Builder
called := 0
err := run(strings.NewReader("quit extra\n\nquit"),&log,func(args []string) string {called++;return "usage"})
expect("Only a single quit exits",err == nil && called == 1 && log.String() == "usage\n",true)
r,w := io.Pipe()
w.CloseWithError(opFmt.Errorf("no signal"))
expect("Reader failure",run(r,&log,func(args []string) string {return ""}) != nil,true)
receiver,writer := io.Pipe()
receiver.Close()
expect("Broken output",run(strings.NewReader("x"),writer,func(args []string) string {return "y"}) != nil,true)
```

## Solution

```go
package main

import (
    "bufio"
    "fmt"
    "io"
    "strings"
)

func words(line string) []string {
    return strings.Fields(strings.ToLower(line))
}

func run(in io.Reader, out io.Writer, execute func([]string) string) error {
    scanner := bufio.NewScanner(in)
    for scanner.Scan() {
        tokens := words(scanner.Text())
        if len(tokens) == 0 {
            continue
        }
        if len(tokens) == 1 && tokens[0] == "quit" {
            return nil
        }
        if _, err := fmt.Fprintln(out, execute(tokens)); err != nil {
            return err
        }
    }
    return scanner.Err()
}
```

## Restored

Keyboard and notebook sessions now use the same loop.
