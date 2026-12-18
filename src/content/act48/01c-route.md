---
id: tide-route
kind: code
language: go
title: Dispatch command handlers
system: Survey prompt
symbol: controller
scene: tests
skills: go-repl
---

## Briefing

Different instruments provide different actions. Use the current handler table so a new action can be plugged in without changing the dispatcher.

## Objective

Implement `dispatch(commands map[string]func([]string) string, tokens []string) string`. Return an empty string for no tokens and "unknown" if the first token has no registered handler. Otherwise call its handler once with just the remaining tokens and return its result. Registered handlers are non-nil.

## Concept

A function can be the value in a Go map. Use the comma-ok form to distinguish a missing key before calling the value. A slice starting at index one holds all the arguments except the verb. A one-word command still supplies a valid empty slice.

## Hints

1. Check the slice length before indexing it.
2. Check which token the handler sees first.

## Starter: guided

```diff
-    return run(tokens[1:])
+    // Did the verb slip into the arguments?
+    return run(tokens)
```

## Starter: standard

```go
package main

func dispatch(commands map[string]func([]string) string, tokens []string) string {
    return ""
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
commands := map[string]func([]string) string{
    "inspect": func(args []string) string { return opFmt.Sprint(args) },
}
expect("Absent verb",dispatch(commands,nil),"")
expect("Unknown verb",dispatch(commands,[]string{"find"}),"unknown")
expect("Pass arguments",dispatch(commands,[]string{"inspect","clam"}),"[clam]")
```

## Hidden checks

```go
calls := 0
handlers := map[string]func([]string) string{
    "list":func(args []string) string { calls++; return opFmt.Sprint(len(args)) },
}
expect("No arguments",dispatch(handlers,[]string{"list"}),"0")
expect("Run once",calls,1)
```

## Solution

```go
package main

func dispatch(commands map[string]func([]string) string, tokens []string) string {
    if len(tokens) == 0 {
        return ""
    }
    run, ok := commands[tokens[0]]
    if !ok {
        return "unknown"
    }
    return run(tokens[1:])
}
```

## Restored

The console can run a registered command without knowing how the handler works.
