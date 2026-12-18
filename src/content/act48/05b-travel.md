---
id: tide-travel
kind: code
language: go
title: Move only after a successful load
system: Shore commands
symbol: controller
scene: tests
skills: go-repl, go-guide
---

## Briefing

A team tried to reach the next pool while the radio was offline. Preserve their position so retrying next does not skip a site.

## Objective

Implement `navigate(current *int, total int, verb string, load func(int) (Page, error)) string`. For list, next or prev use destination to compute the target. Call load once, even when already at a boundary. On error return "unavailable" and keep the current page number. On success write the target to current and return the page formatted by list.

## Concept

The proposed page number is a local value. The pointer refers to the position shared across commands. Wait until the page loads before changing that shared position. A failed attempt then leaves enough information for a clean retry.

## Hints

1. Read the starting position with *current.
2. When the request fails, the caller should still be standing at the previous site.

## Starter: guided

```diff
-    if err != nil {
+    // Was the move committed before the radio replied?
+    *current = target; if err != nil {
```

## Starter: standard

```go
package main

import (
    "strings"
)

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

func destination(current, total int, verb string) int {
    if verb == "next" && current < total {
        return current + 1
    }
    if verb == "prev" && current > 1 {
        return current - 1
    }
    return current
}

func list(p Page) string {
    ids := make([]string, 0, len(p.Finds))
    for _, item := range p.Finds {
        ids = append(ids, item.ID)
    }
    if len(ids) == 0 {
        return p.Site + " | none"
    }
    return p.Site + " | " + strings.Join(ids, ", ")
}

func navigate(current *int, total int, verb string, load func(int) (Page, error)) string {
    return "unavailable"
}
```

## Starter: challenge

```go
package main

import (
    "strings"
)

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

func destination(current, total int, verb string) int {
    if verb == "next" && current < total {
        return current + 1
    }
    if verb == "prev" && current > 1 {
        return current - 1
    }
    return current
}

func list(p Page) string {
    ids := make([]string, 0, len(p.Finds))
    for _, item := range p.Finds {
        ids = append(ids, item.ID)
    }
    if len(ids) == 0 {
        return p.Site + " | none"
    }
    return p.Site + " | " + strings.Join(ids, ", ")
}
```

## Checks

```go
current := 1
lost := func(id int) (Page,error) { return Page{},opFmt.Errorf("offline") }
expect("Failed request",navigate(&current,3,"next",lost),"unavailable")
expect("Stay put",current,1)
current = 1
ok := func(id int) (Page,error) {return Page{Site:opFmt.Sprint(id)},nil}
expect("Next site",navigate(&current,3,"next",ok),"2 | none")
expect("Update position",current,2)
```

## Hidden checks

```go
current := 3
calls := 0
load := func(id int) (Page,error) { calls++; return Page{Site:opFmt.Sprint(id)},nil }
expect("Last site",navigate(&current,3,"next",load),"3 | none")
expect("Previous site",navigate(&current,3,"prev",load),"2 | none")
expect("List again",navigate(&current,3,"list",load),"2 | none")
expect("Once per command",calls,3)
```

## Solution

```go
package main

import (
    "strings"
)

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

func destination(current, total int, verb string) int {
    if verb == "next" && current < total {
        return current + 1
    }
    if verb == "prev" && current > 1 {
        return current - 1
    }
    return current
}

func list(p Page) string {
    ids := make([]string, 0, len(p.Finds))
    for _, item := range p.Finds {
        ids = append(ids, item.ID)
    }
    if len(ids) == 0 {
        return p.Site + " | none"
    }
    return p.Site + " | " + strings.Join(ids, ", ")
}

func navigate(current *int, total int, verb string, load func(int) (Page, error)) string {
    target := destination(*current, total, verb)
    p, err := load(target)
    if err != nil {
        return "unavailable"
    }
    *current = target
    return list(p)
}
```

## Restored

A dropped connection no longer moves the crew down the coast.
