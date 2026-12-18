---
id: tide-note
kind: code
language: go
title: Record a first sighting
system: Specimen journal
symbol: instrument
scene: tests
skills: go-guide
---

## Briefing

Two sites share several species. Preserve the site where each ID was first observed during the session.

## Objective

Implement `note(book map[string]string, site string, item Specimen) string`. The book is an initialized map of IDs to first sites. For a new ID, store site and return "saved " followed by its ID. For a known ID, leave the map unchanged and return "known " followed by its ID.

## Concept

Go passes a map value that refers to the same underlying data. Mutations through that value are visible to the caller. Test for the key with a comma-ok lookup before deciding whether to write. The value is the original location, not a counter.

## Hints

1. Use item.ID as the map key.
2. A return visit should not replace the original location.

## Starter: guided

```diff
-        return "known " + item.ID
+        // What should a repeat visit say?
+        return "saved " + item.ID
```

## Starter: standard

```go
package main

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

func note(book map[string]string, site string, item Specimen) string {
    return ""
}
```

## Starter: challenge

```go
package main

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}
```

## Checks

```go
book := make(map[string]string)
item := Specimen{ID:"shrimp"}
expect("New entry",note(book,"Beach",item),"saved shrimp")
expect("Repeat",note(book,"Inlet",item),"known shrimp")
expect("First location",book["shrimp"],"Beach")
```

## Hidden checks

```go
book := map[string]string{"shell":"Bay"}
note(book,"Pier",Specimen{ID:"ray"})
expect("Different species",book,map[string]string{"shell":"Bay","ray":"Pier"})
```

## Solution

```go
package main

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

func note(book map[string]string, site string, item Specimen) string {
    if _, exists := book[item.ID]; exists {
        return "known " + item.ID
    }
    book[item.ID] = site
    return "saved " + item.ID
}
```

## Restored

The journal preserves the first sighting of every recorded specimen.
