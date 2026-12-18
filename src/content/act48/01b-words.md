---
id: tide-words
kind: code
language: go
title: Normalize a command
system: Survey prompt
symbol: controller
scene: tests
skills: go-repl
---

## Briefing

Wet gloves make typing awkward. The guide should understand extra spaces and inconsistent capitalization.

## Objective

Implement `words(line string) []string`. Return the lowercase words of the command in order, separating on runs of whitespace. Preserve punctuation and repeated arguments. Return a non-nil empty slice for a blank line.

## Concept

`strings.Fields` splits on whitespace, including tabs. It skips leading and trailing whitespace without adding empty tokens. `strings.ToLower` works on the whole string. Here the guide treats both commands and specimen IDs as case insensitive.

## Hints

1. Trim and split with one standard library function.
2. Check whether the specimen name was lowercased too.

## Starter: guided

```diff
-    return strings.Fields(strings.ToLower(line))
+    // What happens if the operator uses capitals?
+    return strings.Fields(line)
```

## Starter: standard

```go
package main

import (
    "strings"
)

func words(line string) []string {
    return []string{}
}
```

## Starter: challenge

```go
package main

import (
    "strings"
)
```

## Checks

```go
expect("Spaces", words("  list   "), []string{"list"})
expect("Mixed case", words("InSpect\tRED-CRAB"), []string{"inspect","red-crab"})
```

## Hidden checks

```go
expect("Blank", words("  \t"), []string{})
expect("Repeat", words("Save   S1 S1"), []string{"save","s1","s1"})
```

## Solution

```go
package main

import (
    "strings"
)

func words(line string) []string {
    return strings.Fields(strings.ToLower(line))
}
```

## Restored

The prompt understands station shorthand in mixed case.
