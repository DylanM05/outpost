---
id: coast-get
kind: code
language: go
title: Prepare a forecast lookup
system: Weather link
symbol: equipment
scene: tests
skills: go-http
---

## Briefing

The forecast office publishes readings at a supplied URL. Prepare a request that can be inspected before it leaves the office.

## Objective

Implement `lookup(address string) (*http.Request, error)`. Build a GET request for address with no body and return the request and error from Go’s constructor. Preserve the query string. Do not send it. Invalid URL escapes must produce an error.

## Concept

`http.NewRequest(method, url, body)` returns a request pointer and an error. Go provides constants such as `http.MethodGet`. Pass nil for a request with no payload. A function with matching return types can return both results of another call directly. Check the error before dereferencing a request pointer.

## Hints

1. Use the net/http constructor with the full address.
2. GET retrieves the representation. HEAD requests only the headers.

## Starter: guided

```diff
-    return http.NewRequest(http.MethodGet, address, nil)
+    // Which method requests the forecast body?
+    return http.NewRequest(http.MethodHead, address, nil)
```

## Starter: standard

```go
package main

import (
    "net/http"
)

func lookup(address string) (*http.Request, error) {
    return nil, nil
}
```

## Starter: challenge

```go
package main

import (
    "net/http"
)
```

## Checks

```go
req, err := lookup("https://coast.example/waves?day=2")
expect("Valid address", err == nil && req != nil, true)
expect("Request method", req.Method, "GET")
expect("Preserve target", req.URL.RequestURI(), "/waves?day=2")
```

## Hidden checks

```go
req, err := lookup("https://bay.example/")
expect("No payload",err == nil && req.Body == nil,true)
_, invalid := lookup("https://coast.example/%zz")
expect("Bad URL",invalid != nil,true)
```

## Solution

```go
package main

import (
    "net/http"
)

func lookup(address string) (*http.Request, error) {
    return http.NewRequest(http.MethodGet, address, nil)
}
```

## Restored

The operator can inspect a complete forecast request before sending it.
