---
id: coast-exchange
kind: code
language: go
title: Separate delivery errors from HTTP status
system: Response monitor
symbol: controller
scene: tests
skills: go-client
---

## Briefing

The dock is reporting every failed lookup as a network outage. A missing forecast and an unreachable host require different responses.

## Objective

Implement `outcome(resp *http.Response, err error) string`. Return "transport" whenever err is non-nil. Otherwise the response is non-nil. Return "ok" for 2xx, "missing" for 404 and "http" for every other status. The caller owns any response body for this exercise.

## Concept

Go’s http.Client.Do can return a valid HTTP response with a 404 or 503 status and no Go error. Check err first. When the transport fails, there may be no response to inspect. When it succeeds, examine StatusCode separately from any errors that might later arise when decoding the body.

## Hints

1. Use an early return for transport errors.
2. A server can successfully deliver a message that describes a missing resource.

## Starter: guided

```diff
-        return "missing"
+        // Did the service send a response for this missing forecast?
+        return "transport"
```

## Starter: standard

```go
package main

import (
    "net/http"
)

func outcome(resp *http.Response, err error) string {
    return "http"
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
expect("Offline",outcome(nil,opFmt.Errorf("unreachable")),"transport")
expect("Station missing",outcome(&http.Response{StatusCode:404},nil),"missing")
expect("Created",outcome(&http.Response{StatusCode:201},nil),"ok")
```

## Hidden checks

```go
expect("Redirect",outcome(&http.Response{StatusCode:302},nil),"http")
expect("Service unavailable",outcome(&http.Response{StatusCode:503},nil),"http")
expect("Error takes priority",outcome(&http.Response{StatusCode:200},opFmt.Errorf("failed policy")),"transport")
expect("No content",outcome(&http.Response{StatusCode:204},nil),"ok")

expect("Plain success",outcome(&http.Response{StatusCode:200},nil),"ok")
expect("Last success code",outcome(&http.Response{StatusCode:299},nil),"ok")
expect("First redirect code",outcome(&http.Response{StatusCode:300},nil),"http")
```

## Solution

```go
package main

import (
    "net/http"
)

func outcome(resp *http.Response, err error) string {
    if err != nil {
        return "transport"
    }
    if resp.StatusCode == http.StatusNotFound {
        return "missing"
    }
    if resp.StatusCode >= 200 && resp.StatusCode < 300 {
        return "ok"
    }
    return "http"
}
```

## Restored

Operators can tell a missing report from a broken connection.
