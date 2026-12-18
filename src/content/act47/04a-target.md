---
id: coast-target
kind: code
language: go
title: Inspect the request target
system: Address reader
symbol: instrument
scene: tests
skills: go-urls
---

## Briefing

A URL copied from a browser contains a fragment. The route log should record only what the client sends to the server.

## Objective

Implement `target(raw string) string`. Parse an absolute HTTP or HTTPS URL. Return the escaped path and optional query exactly as sent in a request target. A missing path becomes /. Leave out the scheme, host and fragment. Return an empty string on parse failure.

## Concept

A URI identifies a resource. In a web URL the scheme selects a protocol, the authority identifies the host and optional port, the path locates a resource and the query supplies parameters. A fragment identifies a part of a representation on the client. `u.RequestURI()` constructs the target using the escaped path and the raw query.

## Hints

1. Use url.Parse and check its error.
2. The query matters even when the path has no escapes.

## Starter: guided

```diff
-    return u.RequestURI()
+    // What happens to a query after the path?
+    return u.EscapedPath()
```

## Starter: standard

```go
package main

import (
    "net/url"
)

func target(raw string) string {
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
expect("Ignore anchor", target("https://bay.example/maps#top"), "/maps")
expect("Keep filters", target("https://bay.example/waves?day=3#now"), "/waves?day=3")
```

## Hidden checks

```go
expect("Root", target("http://a.example"), "/")
expect("Encoded segment", target("https://a.example/Pier%2FA?t=x+y"), "/Pier%2FA?t=x+y")
expect("Bad URL", target("https://a.example/%qq"), "")
```

## Solution

```go
package main

import (
    "net/url"
)

func target(raw string) string {
    u, err := url.Parse(raw)
    if err != nil {
        return ""
    }
    return u.RequestURI()
}
```

## Restored

The route log excludes page anchors and preserves query parameters.
