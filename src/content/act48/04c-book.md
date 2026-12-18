---
id: tide-book
kind: code
language: go
title: Print the field journal
system: Specimen journal
symbol: instrument
scene: tests
skills: go-guide
---

## Briefing

The crew needs a stable alphabetical index to compare surveys printed at different times.

## Objective

Implement `journal(book map[string]string) string`. Return the string "empty" for a nil or empty journal. Otherwise sort IDs in ascending Go string order, format each as `id@site` and join the entries with a comma and a space. Do not change the map.

## Concept

Map iteration order in Go is unspecified. Copy the keys to a slice and use `sort.Strings`. Now a loop over those sorted IDs can look up each site in the original map. Sort the keys before constructing display text so one ID can be a prefix of another.

## Hints

1. Check length before formatting.
2. The separator is a comma followed by a space.

## Starter: guided

```diff
-    return strings.Join(entries, ", ")
+    // How should adjacent observations be separated?
+    return strings.Join(entries, ",")
```

## Starter: standard

```go
package main

import (
    "sort"
    "strings"
)

func journal(book map[string]string) string {
    return "empty"
}
```

## Starter: challenge

```go
package main

import (
    "sort"
    "strings"
)
```

## Checks

```go
expect("Blank journal", journal(nil), "empty")
expect("One find", journal(map[string]string{"ray":"Inlet"}), "ray@Inlet")
expect("Ordered finds", journal(map[string]string{"ray":"Beach","eel":"Cave"}), "eel@Cave, ray@Beach")
```

## Hidden checks

```go
expect("Sort IDs first", journal(map[string]string{"eel-2":"A","eel":"Z"}), "eel@Z, eel-2@A")
expect("New map", journal(make(map[string]string)), "empty")
```

## Solution

```go
package main

import (
    "sort"
    "strings"
)

func journal(book map[string]string) string {
    ids := make([]string, 0, len(book))
    for id := range book {
        ids = append(ids, id)
    }
    if len(ids) == 0 {
        return "empty"
    }
    sort.Strings(ids)
    entries := make([]string, 0, len(ids))
    for _, id := range ids {
        entries = append(entries, id+"@"+book[id])
    }
    return strings.Join(entries, ", ")
}
```

## Restored

Every printed journal follows the same ordering.
