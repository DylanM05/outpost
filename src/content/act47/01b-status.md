---
id: coast-status
kind: code
language: go
title: Recognize successful responses
system: Weather link
symbol: equipment
scene: tests
skills: go-http
---

## Briefing

The dock accepts updates with several different success codes. A redirect should never light the completed lamp.

## Objective

Implement `success(code int) bool`. Return true for the entire HTTP success class, from 200 through 299 inclusive. Return false for all other integers.

## Concept

The first decimal digit of a three-digit HTTP status identifies its class. Codes in the 100s are informational. The 200s indicate success and the 300s usually indicate redirection. The 400s and 500s describe client and server errors. A successful 204 response has no content.

## Hints

1. Use a lower and an upper bound.
2. The first redirect is just outside the successful range.

## Starter: guided

```diff
-    return code >= 200 && code < 300
+    // Does 300 belong to the success class?
+    return code >= 200 && code <= 300
```

## Starter: standard

```go
package main

func success(code int) bool {
    return false
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
expect("Created", success(201), true)
expect("No content", success(204), true)
expect("Multiple choices", success(300), false)
```

## Hidden checks

```go
expect("Informational", success(199), false)
expect("OK", success(200), true)
expect("Last success", success(299), true)
expect("Server failure", success(503), false)
```

## Solution

```go
package main

func success(code int) bool {
    return code >= 200 && code < 300
}
```

## Restored

The lamp follows the whole success class.
