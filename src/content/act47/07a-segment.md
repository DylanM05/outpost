---
id: coast-segment
kind: code
language: go
title: Keep a station in one path segment
system: Route selector
symbol: instrument
scene: tests
skills: go-urls
---

## Briefing

A station called Bay/West appears to live in two directories. The slash is part of the station name.

## Objective

Implement `stationPath(name string) string`. Return /v1/stations/ followed by the name encoded as one URL path segment. Use net/url. Names are nonempty and exclude the single-dot and double-dot directory names. Treat a percent sign in the original name as a literal character.

## Concept

Each slash in a URL path separates two segments. Escape only the variable segment before joining it to the fixed prefix. `url.PathEscape` encodes a slash inside a name as %2F. A space in a path is %20. A query encoder has different rules for spaces and plus signs.

## Hints

1. Keep the leading slash and the path separators as written.
2. Compare the spelling of a space in the path with its spelling in a form query.

## Starter: guided

```diff
-    return "/v1/stations/" + url.PathEscape(name)
+    // Which part of the URL are you constructing?
+    return "/v1/stations/" + url.QueryEscape(name)
```

## Starter: standard

```go
package main

import (
    "net/url"
)

func stationPath(name string) string {
    return "/v1/stations/"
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
expect("Simple code", stationPath("North"), "/v1/stations/North")
expect("Space and slash", stationPath("Bay/West 2"), "/v1/stations/Bay%2FWest%202")
```

## Hidden checks

```go
expect("Literal percent", stationPath("A%2FB"), "/v1/stations/A%252FB")
expect("Fragment marker", stationPath("A#1"), "/v1/stations/A%231")
expect("Plus sign", stationPath("A+B"), "/v1/stations/A+B")
```

## Solution

```go
package main

import (
    "net/url"
)

func stationPath(name string) string {
    return "/v1/stations/" + url.PathEscape(name)
}
```

## Restored

Each station now occupies exactly one segment of the service route.
