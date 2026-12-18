---
id: coast-authorize
kind: code
language: go
title: Set the crew credential
system: Header rack
symbol: equipment
scene: tests
skills: go-http
---

## Briefing

The harbor client sometimes reuses a prepared request after a crew signs out. An old authorization header must not travel with the next crew.

## Objective

Implement `authorize(req *http.Request, token string)`. For a prepared request to the trusted HTTPS service, set exactly one Authorization header containing Bearer, a space and the supplied nonempty token. For an empty token remove that header. Leave the URL and all other headers unchanged. The exercise uses invented tokens.

## Concept

An authorization field carries a credential separately from the URL. `Header.Set` replaces an old value and `Header.Del` removes the field entirely. A blank value still leaves a field present. Use the supplied test strings here and avoid printing credentials.

## Hints

1. Check for an empty token before setting a new value.
2. The sign-out path must clear any earlier authorization.

## Starter: guided

```diff
-        req.Header.Del("Authorization")
+        // Does the header still exist with an empty value?
+        req.Header.Set("Authorization", "")
```

## Starter: standard

```go
package main

import (
    "net/http"
)

func authorize(req *http.Request, token string) {
    // Update the credential.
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
req, _ := http.NewRequest("GET","https://bay.example/",nil)
authorize(req,"training")
expect("Crew session",req.Header.Get("Authorization"),"Bearer training")
authorize(req,"")
expect("Signed out",len(req.Header.Values("Authorization")),0)
```

## Hidden checks

```go
req, _ := http.NewRequest("GET","https://bay.example/?day=1",nil)
req.Header.Set("Accept","application/json")
authorize(req,"before")
authorize(req,"after")
expect("One current token",req.Header.Values("Authorization"),[]string{"Bearer after"})
expect("Unchanged URL",req.URL.String(),"https://bay.example/?day=1")
expect("Other headers",req.Header.Get("Accept"),"application/json")
```

## Solution

```go
package main

import (
    "net/http"
)

func authorize(req *http.Request, token string) {
    if token == "" {
        req.Header.Del("Authorization")
        return
    }
    req.Header.Set("Authorization", "Bearer "+token)
}
```

## Restored

Switching crews now removes the previous authorization field.
