---
id: coast-query
kind: code
language: go
title: Preserve the forecast filters
system: Route selector
symbol: instrument
scene: tests
skills: go-urls
---

## Briefing

The operator selects a day on a chart already filtered by several buoys. Appending a second day confused the chart service.

## Objective

Implement `forDay(address, day string) string`. Set the day query parameter on the supplied URL. Replace all previous day values and keep all other values, including repeated filters and any fragment. Return the URL using Go’s standard sorted query encoding. The input query is well formed. Return an empty string for a URL parse error.

## Concept

`u.Query()` returns a separate url.Values map. `Set` replaces all entries under one key and `Add` appends another. Encode the map with `values.Encode()` and assign the result to `u.RawQuery` before calling `u.String()`. Pass unescaped values to Set so the encoder handles spaces and ampersands exactly once.

## Hints

1. Changing a query map does not automatically change the original URL.
2. A day has a single value even when the old URL contains two.

## Starter: guided

```diff
-    values.Set("day", day)
+    // Should old days remain in this query?
+    values.Add("day", day)
```

## Starter: standard

```go
package main

import (
    "net/url"
)

func forDay(address, day string) string {
    return address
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
expect("New filter", forDay("https://bay.example/map","high tide"), "https://bay.example/map?day=high+tide")
expect("Replace day", forDay("https://bay.example/map?day=1&day=2","3"), "https://bay.example/map?day=3")
```

## Hidden checks

```go
expect("Keep repeated values", forDay("https://bay.example/?tag=C&tag=B#now","a&b"), "https://bay.example/?day=a%26b&tag=C&tag=B#now")
expect("Invalid URL", forDay("https://bay.example/%zz","2"), "")
expect("Empty selection", forDay("https://bay.example/",""), "https://bay.example/?day=")
```

## Solution

```go
package main

import (
    "net/url"
)

func forDay(address, day string) string {
    u, err := url.Parse(address)
    if err != nil {
        return ""
    }
    values := u.Query()
    values.Set("day", day)
    u.RawQuery = values.Encode()
    return u.String()
}
```

## Restored

Changing the forecast day leaves every buoy selection intact.
