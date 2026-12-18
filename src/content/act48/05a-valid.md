---
id: tide-valid
kind: code
language: go
title: Reject incomplete commands
system: Shore commands
symbol: controller
scene: tests
skills: go-repl
---

## Briefing

The guide used to panic when the operator typed inspect and pressed Enter. Check commands before touching an argument or contacting the service.

## Objective

Implement `valid(args []string) bool`. Assume normalized tokens. Return true for list, next, prev, journal and help only when they have no arguments. Accept inspect and save only with exactly one ID. Reject every other input including an empty slice. The outer loop handles quit.

## Concept

Command validation is a small grammar. Group verbs with identical argument counts into a single switch case. The verb itself contributes one token. Check length before reading index zero and require an exact count so misspelled commands fail predictably.

## Hints

1. Recognize groups by verb, then validate their total token count.
2. A specimen ID may be a single token only.

## Starter: guided

```diff
-        return len(args) == 2
+        // What happens when there are two IDs?
+        return len(args) >= 2
```

## Starter: standard

```go
package main

func valid(args []string) bool {
    return false
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Show the list", valid([]string{"list"}), true)
expect("One ID", valid([]string{"inspect","ray"}), true)
expect("Surplus ID", valid([]string{"save","ray","eel"}), false)
expect("Empty line", valid(nil), false)
```

## Hidden checks

```go
for _, verb := range []string{"help","journal","next","prev"} {
    expect(verb,valid([]string{verb}) && !valid([]string{verb,"extra"}),true)
}
expect("Missing ID",valid([]string{"save"}),false)
expect("Save one",valid([]string{"save","eel"}),true)
expect("Unknown",valid([]string{"read"}),false)
```

## Solution

```go
package main

func valid(args []string) bool {
    if len(args) == 0 {
        return false
    }
    switch args[0] {
    case "list", "next", "prev", "journal", "help":
        return len(args) == 1
    case "inspect", "save":
        return len(args) == 2
    }
    return false
}
```

## Restored

Incomplete requests are rejected before any network work starts.
