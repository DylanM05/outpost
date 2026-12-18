---
id: coast-scheme
kind: code
language: go
title: Check the forecast endpoint
system: Secure channel
symbol: equipment
scene: tests
skills: go-client
---

## Briefing

The crew enters the forecast server’s base address before a trip. The client requires an HTTPS origin with no embedded credentials.

## Objective

Implement `validBase(raw string) bool`. Return true only for a parseable URL with https scheme, a nonempty hostname, no user information, no query or fragment and a path that is empty or exactly /. A port is allowed. Reject a bare question mark or hash as well. This checks the format of a configured origin. It does not decide which hosts the crew should trust.

## Concept

HTTPS uses TLS to protect communication with the service. Go’s default HTTP transport verifies the server certificate when it connects. Parsing an address does not establish that connection. Inspect the parsed scheme, hostname and user info separately. `strings.ContainsAny(raw, "?#")` checks the original delimiters even if their content is empty. Use `u.EscapedPath()` for the exact path spelling.

## Hints

1. Check err before using the parsed fields. Look at Hostname(), not only Host.
2. Credentials belong outside the base address. Even a username alone sets the User field.

## Starter: guided

```diff
-    if u.User != nil || strings.ContainsAny(raw, "?#") {
+    // Should a copied URL carry a username?
+    if strings.ContainsAny(raw, "?#") {
```

## Starter: standard

```go
package main

import (
    "net/url"
    "strings"
)

func validBase(raw string) bool {
    return false
}
```

## Starter: challenge

```go
package main

import (
    "net/url"
    "strings"
)
```

## Checks

```go
expect("HTTPS port", validBase("https://bay.example:8443/"), true)
expect("Plain HTTP", validBase("http://bay.example"), false)
expect("User information", validBase("https://team@bay.example"), false)
```

## Hidden checks

```go
expect("No host", validBase("https://:9000"), false)
expect("Not an origin", validBase("https://bay.example/waves"), false)
expect("Unexpected query", validBase("https://bay.example/?"), false)
expect("Empty fragment", validBase("https://bay.example#"), false)
expect("Broken escape", validBase("https://bay.example/%qq"), false)
expect("Simple origin", validBase("https://bay.example"), true)
```

## Solution

```go
package main

import (
    "net/url"
    "strings"
)

func validBase(raw string) bool {
    u, err := url.Parse(raw)
    if err != nil || u.Scheme != "https" || u.Hostname() == "" {
        return false
    }
    if u.User != nil || strings.ContainsAny(raw, "?#") {
        return false
    }
    path := u.EscapedPath()
    return path == "" || path == "/"
}
```

## Restored

The settings panel catches unsuitable base URLs before the client connects.
