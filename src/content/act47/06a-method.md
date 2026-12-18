---
id: coast-method
kind: code
language: go
title: Pick a buoy operation
system: Request console
symbol: controller
scene: tests
skills: go-http
---

## Briefing

The buoy service records observations, replaces known settings and removes retired devices. Each operation has its own HTTP method.

## Objective

Implement `method(action string) string`. Return the HTTP method for these exact service operations. Read uses GET, create uses POST, replace uses PUT and remove uses DELETE. Input names are lowercase. Return an empty string for unknown actions.

## Concept

GET retrieves a resource. This service uses POST on the collection to create a new entry, PUT on a known URL to replace its representation, and DELETE to remove it. Repeating a POST could create another entry. Repeating an identical PUT has the same intended effect on the resource.

## Hints

1. Use a switch or a map with net/http method constants.
2. A full replacement targets an existing URL.

## Starter: guided

```diff
-        "replace": http.MethodPut,
+        // Which method replaces at a known address?
+        "replace": http.MethodPost,
```

## Starter: standard

```go
package main

import (
    "net/http"
)

func method(action string) string {
    return ""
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
expect("Read", method("read"), "GET")
expect("Create", method("create"), "POST")
expect("Replace", method("replace"), "PUT")
```

## Hidden checks

```go
expect("Remove", method("remove"), "DELETE")
expect("Unknown", method("retry"), "")
expect("Exact names", method("Create"), "")
```

## Solution

```go
package main

import (
    "net/http"
)

func method(action string) string {
    methods := map[string]string{
        "read": http.MethodGet,
        "create": http.MethodPost,
        "replace": http.MethodPut,
        "remove": http.MethodDelete,
    }
    return methods[action]
}
```

## Restored

The buoy console selects a method for each supported operation.
