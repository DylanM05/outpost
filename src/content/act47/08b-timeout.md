---
id: coast-timeout
kind: code
language: go
title: Limit the whole request
system: Secure channel
symbol: equipment
scene: tests
skills: go-client
---

## Briefing

A storm can interrupt a response halfway through its body. The forecast station needs a finite wait even if the server sends its headers promptly.

## Objective

Implement `forecastClient(seconds int) *http.Client`. Return a new HTTP client with its Timeout set to the supplied whole seconds. For a nonpositive input use five seconds. Positive inputs are at most 60. Keep the default transport and leave the global default client untouched.

## Concept

An http.Client timeout covers connecting, redirects and reading the response body. A zero timeout leaves the client without an overall deadline. A `time.Duration` counts nanoseconds. Convert the integer with `time.Duration(seconds)` before multiplying by `time.Second`. Configure one client and reuse it for multiple requests.

## Hints

1. Return a pointer to a new http.Client struct.
2. A settings value of zero should choose the fallback timeout.

## Starter: guided

```diff
-    if seconds <= 0 {
+    // What is the default when no timeout was selected?
+    if seconds < 0 {
```

## Starter: standard

```go
package main

import (
    "net/http"
    "time"
)

func forecastClient(seconds int) *http.Client {
    return &http.Client{}
}
```

## Starter: challenge

```go
package main

import (
    "net/http"
    "time"
)
```

## Checks

```go
expect("Three seconds", forecastClient(3).Timeout, 3*time.Second)
expect("Fallback", forecastClient(0).Timeout, 5*time.Second)
```

## Hidden checks

```go
expect("Negative setting", forecastClient(-1).Timeout, 5*time.Second)
expect("Independent clients", forecastClient(4) != forecastClient(4), true)
expect("Default transport", forecastClient(60).Transport == nil, true)
expect("Global untouched", http.DefaultClient.Timeout, time.Duration(0))
```

## Solution

```go
package main

import (
    "net/http"
    "time"
)

func forecastClient(seconds int) *http.Client {
    if seconds <= 0 {
        seconds = 5
    }
    return &http.Client{Timeout: time.Duration(seconds) * time.Second}
}
```

## Restored

The operator can bound a request without replacing certificate verification.
