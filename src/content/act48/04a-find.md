---
id: tide-find
kind: code
language: go
title: Inspect a specimen
system: Specimen journal
symbol: instrument
scene: tests
skills: go-guide
---

## Briefing

The tide line is scattered with similar shells. The field guide must show the exact ID from the current survey page.

## Objective

Implement `find(p Page, id string) (Specimen, bool)`. Look for a specimen with the exact supplied ID on p. Return the first matching record and true, or a zero-valued Specimen and false. Both the catalog and command parser already use lowercase IDs.

## Concept

In a range loop the value is a copy of the current element. Returning that copy is useful here because both fields are strings. Report a failed search only after examining every candidate. A separate boolean lets the caller distinguish absence from a record with an empty description.

## Hints

1. Return early on a match.
2. How many items should you inspect if the first one does not match?

## Starter: guided

```diff
-    for _, item := range p.Finds {
+    // Could the requested ID appear later in the survey?
+    for _, item := range p.Finds[:1] {
```

## Starter: standard

```go
package main

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

func find(p Page, id string) (Specimen, bool) {
    return Specimen{}, false
}
```

## Starter: challenge

```go
package main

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
p := Page{Finds:[]Specimen{{ID:"clam",Detail:"Blue"},{ID:"limpet",Detail:"Cone"}}}
first, a := find(p,"clam")
last, b := find(p,"limpet")
expect("First entry",a && first.Detail == "Blue",true)
expect("Later entry",b && last.Detail == "Cone",true)
_, missing := find(p,"lamp")
expect("No partial match",missing,false)
```

## Hidden checks

```go
empty, ok := find(Page{},"kelp")
expect("Quiet site",!ok && empty.ID == "" && empty.Detail == "",true)
p := Page{Finds:[]Specimen{{ID:"ray",Detail:"First"},{ID:"ray",Detail:"Later"}}}
item, found := find(p,"ray")
expect("First match wins",found && item.Detail == "First",true)
```

## Solution

```go
package main

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

func find(p Page, id string) (Specimen, bool) {
    for _, item := range p.Finds {
        if item.ID == id {
            return item, true
        }
    }
    return Specimen{}, false
}
```

## Restored

The ranger can inspect any entry in the current pool.
