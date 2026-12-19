---
id: coast-roundtrip
kind: predict
language: go
title: Trace a forecast request
system: Weather link
symbol: equipment
scene: console
skills: go-http, reading-code
---

## Briefing

The coastal dispatchers are moving their forecast lookup from paper to HTTP. Inspect one exchange without opening a connection.

## Objective

Separate the request host from the request URI, then read the recorded response. Type each line exactly as it prints.

## Concept

An HTTP client sends a method, a target, headers and sometimes a body. The server returns a status, headers and possibly its own body. `http.NewRequest` constructs a request. Sending it is a separate step. A local `httptest.ResponseRecorder` lets you examine a response written by handler code without a running server. The request URI contains the path and query. The host travels separately.

## Hints

1. The request URI starts at the first slash after the hostname.
2. The recorder stores the status number and the body independently.

## Program

```go
package main

import (
    "fmt"
    "net/http"
    "net/http/httptest"
)

func main() {
    req, _ := http.NewRequest("GET", "https://coast.example/tide?day=3", nil)
    fmt.Println(req.Method, req.Host)
    fmt.Println(req.URL.RequestURI())
    recorder := httptest.NewRecorder()
    recorder.WriteHeader(200)
    fmt.Fprint(recorder, "falling")
    fmt.Println(recorder.Code, recorder.Body.String())
}
```

## Output

```text
GET coast.example
/tide?day=3
200 falling
```

## Restored

The dispatcher can read both sides of an HTTP exchange.
