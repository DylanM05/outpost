---
id: tide-list
kind: code
language: go
title: List the local specimens
system: Pool directory
symbol: instrument
scene: tests
skills: go-guide
---

## Briefing

The field crew needs a one-line list they can read in a narrow terminal. Long observations belong on the detail screen.

## Objective

Implement `list(p Page) string`. Return the site name, the separator ` | ` and the specimen IDs in survey order separated by comma and space. Use none in place of an empty list. Return no newline. For example, `Pier | ray, crab`.

## Concept

Collect display fields into a string slice and use `strings.Join` with the separator you want between adjacent elements. Deciding what an empty list means belongs to this formatter. The loop that calls it can add the final newline.

## Hints

1. Use the ID field of each specimen.
2. A separator goes only between two adjacent IDs.

## Starter: guided

```diff
-    return p.Site + " | " + strings.Join(ids, ", ")
+    // Which punctuation separates two IDs?
+    return p.Site + " | " + strings.Join(ids, " ")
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

func list(p Page) string {
    return p.Site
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
```

## Checks

```go
expect("One find", list(Page{Site:"Cove",Finds:[]Specimen{{ID:"eel"}}}), "Cove | eel")
expect("Survey order", list(Page{Site:"Pier",Finds:[]Specimen{{ID:"ray"},{ID:"crab"}}}), "Pier | ray, crab")
```

## Hidden checks

```go
expect("No observations", list(Page{Site:"Bay"}), "Bay | none")
expect("No details", list(Page{Site:"Gully",Finds:[]Specimen{{ID:"seal",Detail:"Resting"}}}), "Gully | seal")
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

## Restored

The list fits into a single terminal line.
