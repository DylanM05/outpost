---
id: tide-download
kind: code
language: go
title: Connect the survey service
system: Shore commands
symbol: controller
scene: tests
skills: go-client, go-guide
---

## Briefing

The field office serves one small JSON file per tide pool. Bridge the client from the coastal relay to the field guide’s fetch function.

## Objective

Implement `download(send func(*http.Request) (*http.Response, error), origin string, id int) ([]byte, error)`. Build a GET to the trusted HTTPS origin plus /sites/ and the positive decimal id. The origin has no trailing slash. Return construction or transport errors. Close every received body after successful transport. Require status 200 and return the bytes and error from io.ReadAll. For a different status return nil and a non-nil error. This service bounds each response to a small survey page.

## Concept

`fmt.Sprintf("%s/sites/%d", origin, id)` inserts a string and a decimal integer. Supply the method value client.Do as send when running locally. A closure over send and origin can later expose just the page ID to the cache. Keep JSON decoding in the cache loader.

## Hints

1. Check request construction before calling send.
2. The site endpoint promises a complete document only for 200.

## Starter: guided

```diff
-    if resp.StatusCode != http.StatusOK {
+    // Does a 204 response contain a survey?
+    if resp.StatusCode >= 400 {
```

## Starter: standard

```go
package main

import (
    "fmt"
    "io"
    "net/http"
)

func download(send func(*http.Request) (*http.Response, error), origin string, id int) ([]byte, error) {
    return nil, fmt.Errorf("no connection")
}
```

## Starter: challenge

```go
package main

import (
    "fmt"
    "io"
    "net/http"
)
```

## Checks

```go
seen := ""
send := func(req *http.Request) (*http.Response,error) {
    seen = req.Method + " " + req.URL.String()
    return &http.Response{StatusCode:200,Body:http.NoBody},nil
}
_, err := download(send,"https://guide.example",12)
expect("Requested site",err == nil && seen == "GET https://guide.example/sites/12",true)
empty := func(req *http.Request) (*http.Response,error) {return &http.Response{StatusCode:204,Body:http.NoBody},nil}
_, failed := download(empty,"https://guide.example",2)
expect("No content",failed != nil,true)
```

## Hidden checks

```go
offline := func(req *http.Request) (*http.Response,error) {return nil,opFmt.Errorf("down")}
_, err := download(offline,"https://guide.example",1)
expect("Handle network failure",err != nil,true)
reader, writer := io.Pipe()
writer.Close()
missing := func(req *http.Request) (*http.Response,error) {return &http.Response{StatusCode:404,Body:reader},nil}
_, status := download(missing,"https://guide.example",3)
_, after := reader.Read(make([]byte,1))
expect("Close after error status",status != nil && after == io.ErrClosedPipe,true)
payload, stream := io.Pipe()
go func() {
    stream.Write([]byte("inlet"))
    stream.Close()
}()
ok := func(req *http.Request) (*http.Response,error) {return &http.Response{StatusCode:200,Body:payload},nil}
data, readErr := download(ok,"https://guide.example",2)
expect("Read complete payload",readErr == nil && string(data) == "inlet",true)

called := false
watched := func(req *http.Request) (*http.Response,error) {
    called = true
    return &http.Response{StatusCode:200,Body:http.NoBody},nil
}
_, construction := download(watched,"https://guide.example/%zz",1)
expect("Construction error",!called && construction != nil,true)
```

## Solution

```go
package main

import (
    "fmt"
    "io"
    "net/http"
)

func download(send func(*http.Request) (*http.Response, error), origin string, id int) ([]byte, error) {
    req, err := http.NewRequest(http.MethodGet, fmt.Sprintf("%s/sites/%d", origin, id), nil)
    if err != nil {
        return nil, err
    }
    resp, err := send(req)
    if err != nil {
        return nil, err
    }
    defer resp.Body.Close()
    if resp.StatusCode != http.StatusOK {
        return nil, fmt.Errorf("site status %d", resp.StatusCode)
    }
    return io.ReadAll(resp.Body)
}
```

## Restored

The same guide can use a local test feed or a live HTTP client.
