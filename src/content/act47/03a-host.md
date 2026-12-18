---
id: coast-host
kind: code
language: go
title: Separate a host from its port
system: Coastal names
symbol: controller
scene: tests
skills: go-urls
---

## Briefing

Two instruments share one host but connect to different ports. The resolver needs just the host name.

## Objective

Implement `host(address string) string`. Return the hostname or IP literal without brackets, credentials or port. Return an empty string on a parse error or missing host. Use net/url.

## Concept

The Domain Name System maps names to records, including IP addresses. Only the hostname goes into a name lookup. A URL may also specify credentials or a port. `url.Parse` returns a URL whose Host field may include a port. Its `Hostname()` method removes that port and handles IPv6 brackets.

## Hints

1. Check the parser error before reading the URL.
2. A colon can be part of an IPv6 address. Let the parser find the boundary.

## Starter: guided

```diff
-    return u.Hostname()
+    // Should the resolver receive the port?
+    return u.Host
```

## Starter: standard

```go
package main

import (
    "net/url"
)

func host(address string) string {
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
expect("Simple name", host("https://bay.example/tide"), "bay.example")
expect("Station port", host("https://bay.example:8443/"), "bay.example")
```

## Hidden checks

```go
expect("IPv6", host("https://[2001:db8::5]:443/a"), "2001:db8::5")
expect("Bad escape", host("https://x.example/%zz"), "")
expect("No host", host("/station"), "")
expect("User info", host("https://crew@ridge.example:443"), "ridge.example")
```

## Solution

```go
package main

import (
    "net/url"
)

func host(address string) string {
    u, err := url.Parse(address)
    if err != nil {
        return ""
    }
    return u.Hostname()
}
```

## Restored

The resolver gets just the host portion of each address.
