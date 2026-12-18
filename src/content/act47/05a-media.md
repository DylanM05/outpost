---
id: coast-media
kind: code
language: go
title: Request a JSON response
system: Header rack
symbol: equipment
scene: tests
skills: go-http
---

## Briefing

The chart service offers maps and machine-readable forecasts at the same address. The office wants JSON in the response.

## Objective

Implement `preferJSON(req *http.Request)`. Replace any existing Accept values with one application/json value. Preserve unrelated headers, including Content-Type. The request comes from http.NewRequest.

## Concept

HTTP fields are name and value pairs. Accept expresses a preference for the response representation. Content-Type describes the actual representation in a message. On a Go header map, `Set` replaces existing values and `Add` appends another. Header lookups through Get are case insensitive.

## Hints

1. Use the Header field on the supplied request.
2. Adding a second preference leaves the original value active.

## Starter: guided

```diff
-    req.Header.Set("Accept", "application/json")
+    // Should the old preference survive?
+    req.Header.Add("Accept", "application/json")
```

## Starter: standard

```go
package main

import (
    "net/http"
)

func preferJSON(req *http.Request) {
    // Configure the request headers.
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
req, _ := http.NewRequest("GET","https://bay.example",nil)
preferJSON(req)
expect("JSON requested",req.Header.Get("accept"),"application/json")
preferJSON(req)
expect("One preference",len(req.Header.Values("Accept")),1)
```

## Hidden checks

```go
req, _ := http.NewRequest("POST","https://bay.example",nil)
req.Header.Set("Accept","text/plain")
req.Header.Set("Content-Type","text/csv")
preferJSON(req)
expect("Replaced",req.Header.Values("Accept"),[]string{"application/json"})
expect("Preserved body type",req.Header.Get("Content-Type"),"text/csv")
```

## Solution

```go
package main

import (
    "net/http"
)

func preferJSON(req *http.Request) {
    req.Header.Set("Accept", "application/json")
}
```

## Restored

The API knows which representation the office can read.
