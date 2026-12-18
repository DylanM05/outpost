---
id: coast-reference
kind: code
language: go
title: Follow a relative page link
system: Address reader
symbol: instrument
scene: tests
skills: go-urls
---

## Briefing

The chart service returns the next page as a relative reference. A station link may replace the final segment or just update the query.

## Objective

Implement `follow(base, ref string) string`. Resolve ref against a valid absolute base URL using net/url. Return the resulting URL string or an empty string if either parse fails. Inputs here are trusted navigation links.

## Concept

Appending strings can leave two query strings or an extra directory in the path. Parse the base and reference separately. `baseURL.ResolveReference(link)` follows the reference rules for a child, a parent directory, an absolute path or a query. The base directory depends on its final slash.

## Hints

1. Remember that a base ending in a filename has a different directory from a base ending in a slash.
2. Resolve from the base toward the reference.

## Starter: guided

```diff
-    return origin.ResolveReference(link).String()
+    // Which URL supplies the directory?
+    return link.ResolveReference(origin).String()
```

## Starter: standard

```go
package main

import (
    "net/url"
)

func follow(base, ref string) string {
    return ""
}
```

## Starter: challenge

```go
package main

import (
    "net/url"
)
```

## Checks

```go
expect("Same page", follow("https://bay.example/tide",""), "https://bay.example/tide")
expect("Parent", follow("https://bay.example/a/b/","../c"), "https://bay.example/a/c")
```

## Hidden checks

```go
expect("Only query", follow("https://bay.example/stations?page=1","?page=2"), "https://bay.example/stations?page=2")
expect("Bad link", follow("https://bay.example","%qq"), "")
expect("Bad base", follow("https://bay.example/%qq","/t"), "")
```

## Solution

```go
package main

import (
    "net/url"
)

func follow(base, ref string) string {
    origin, err := url.Parse(base)
    if err != nil {
        return ""
    }
    link, err := url.Parse(ref)
    if err != nil {
        return ""
    }
    return origin.ResolveReference(link).String()
}
```

## Restored

The map reader can navigate relative pages from the chart service.
