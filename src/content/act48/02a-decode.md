---
id: tide-decode
kind: code
language: go
title: Open a survey page
system: Pool directory
symbol: instrument
scene: tests
skills: go-guide
---

## Briefing

Each survey page describes one site and its visible specimens. A site with no sightings is different from a report that failed to include the list.

## Objective

Implement `decode(data []byte) (Page, error)`. Decode a JSON object into Page. Return an error for malformed data, a field of the wrong type, an empty site name or a missing or null finds list. An explicit empty array is valid. Preserve specimen order and detail text. On success return the page and nil.

## Concept

An exported slice field can decode a JSON array of objects into typed Go values. A missing field on a fresh struct leaves its slice nil. An explicit empty array creates a non-nil slice with zero elements. Checking only len loses this distinction.

## Hints

1. Start with a fresh Page and pass its address to json.Unmarshal.
2. A zero-length slice can still be a valid observation.

## Starter: guided

```diff
-    if page.Site == "" || page.Finds == nil {
+    // Which empty site supplied a real list?
+    if page.Site == "" || len(page.Finds) == 0 {
```

## Starter: standard

```go
package main

import (
    "encoding/json"
    "fmt"
)

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

func decode(data []byte) (Page, error) {
    return Page{}, nil
}
```

## Starter: challenge

```go
package main

import (
    "encoding/json"
    "fmt"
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
p, err := decode([]byte(`{"site":"Inlet","finds":[{"id":"whelk","detail":"Spiral shell"}]}`))
expect("Specimen record",err == nil && p.Site == "Inlet" && len(p.Finds) == 1 && p.Finds[0].Detail == "Spiral shell",true)
empty, quiet := decode([]byte(`{"site":"Cave","finds":[]}`))
expect("No finds yet",quiet == nil && empty.Finds != nil,true)
_, bad := decode([]byte(`{"site":"Cave"}`))
expect("Incomplete record",bad != nil,true)
```

## Hidden checks

```go
_, invalid := decode([]byte(`{`))
_, absent := decode([]byte(`{"finds":[]}`))
_, nullList := decode([]byte(`{"site":"A","finds":null}`))
expect("Invalid records",invalid != nil && absent != nil && nullList != nil,true)
p, err := decode([]byte(`{"site":"Pier","finds":[{"id":"z"},{"id":"a"}]}`))
expect("Keep survey order",err == nil && p.Finds[0].ID == "z" && p.Finds[1].ID == "a",true)

_, wrongType := decode([]byte(`{"site":"Pier","finds":[{"id":7}]}`))
expect("A numeric specimen ID is an error",wrongType != nil,true)
```

## Solution

```go
package main

import (
    "encoding/json"
    "fmt"
)

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

func decode(data []byte) (Page, error) {
    var page Page
    if err := json.Unmarshal(data, &page); err != nil {
        return Page{}, err
    }
    if page.Site == "" || page.Finds == nil {
        return Page{}, fmt.Errorf("incomplete site")
    }
    return page, nil
}
```

## Restored

The guide can tell an empty tide pool from a broken survey page.
