---
id: coast-close
kind: code
language: go
title: Release the response stream
system: Response monitor
symbol: controller
scene: tests
skills: go-client
---

## Briefing

On the third watch of the night the console runs out of open files. Every HTTP response body needs a predictable owner, even on a bad status.

## Objective

Implement `take(resp *http.Response) ([]byte, error)`. Take ownership of a non-nil response with a body. Close it on every return path. For status 200 return the result of io.ReadAll on the body. Otherwise return nil and an error containing the status number. You may ignore a close error in this read-only exercise.

## Concept

Once a client receives a response without a transport error, its caller must close the body. `defer resp.Body.Close()` schedules the close when the current function returns. Put it before any early return. In a long loop, give each response a short helper function so defers run on each iteration.

## Hints

1. Begin by scheduling the close.
2. Is the close scheduled if the service responds with an error status?

## Starter: guided

```diff
-    defer resp.Body.Close()
+    // Which responses have an open body?
+    if resp.StatusCode == 200 { defer resp.Body.Close() }
```

## Starter: standard

```go
package main

import (
    "fmt"
    "io"
    "net/http"
    "strings"
)

// Local fixture for trying a response without contacting a server.
func response(status int, text string) *http.Response {
    body := io.NopCloser(strings.NewReader(text))
    return &http.Response{StatusCode: status, Body: body}
}

func take(resp *http.Response) ([]byte, error) {
    return nil, nil
}
```

## Starter: challenge

```go
package main

import (
    "fmt"
    "io"
    "net/http"
    "strings"
)

// Local fixture for trying a response without contacting a server.
func response(status int, text string) *http.Response {
    body := io.NopCloser(strings.NewReader(text))
    return &http.Response{StatusCode: status, Body: body}
}
```

## Checks

```go
good := response(200, "calm")
data, err := take(good)
expect("Return payload",err == nil && string(data) == "calm",true)
reader, writer := io.Pipe()
writer.Close()
_, failure := take(&http.Response{StatusCode:404,Body:reader})
_, after := reader.Read(make([]byte,1))
expect("Close after 404",after == io.ErrClosedPipe,true)
expect("Status in error",failure != nil && strings.Contains(failure.Error(),"404"),true)
```

## Hidden checks

```go
down := response(503,"service unavailable")
data, err := take(down)
expect("Failure has no payload",data == nil && err != nil,true)
reader, writer := io.Pipe()
writer.Close()
out, ok := take(&http.Response{StatusCode:200,Body:reader})
_, after := reader.Read(make([]byte,1))
expect("Close empty success",ok == nil && len(out) == 0 && after == io.ErrClosedPipe,true)
lost, source := io.Pipe()
source.CloseWithError(opFmt.Errorf("link lost"))
_, fault := take(&http.Response{StatusCode:200,Body:lost})
_, closed := lost.Read(make([]byte,1))
expect("Close after read error", fault != nil && closed == io.ErrClosedPipe,true)
```

## Solution

```go
package main

import (
    "fmt"
    "io"
    "net/http"
    "strings"
)

// Local fixture for trying a response without contacting a server.
func response(status int, text string) *http.Response {
    body := io.NopCloser(strings.NewReader(text))
    return &http.Response{StatusCode: status, Body: body}
}

func take(resp *http.Response) ([]byte, error) {
    defer resp.Body.Close()
    if resp.StatusCode != http.StatusOK {
        return nil, fmt.Errorf("HTTP %d", resp.StatusCode)
    }
    return io.ReadAll(resp.Body)
}
```

## Restored

Every completed request releases its response stream.
