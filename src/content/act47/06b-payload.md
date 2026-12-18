---
id: coast-payload
kind: code
language: go
title: Send a new observation
system: Request console
symbol: controller
scene: tests
skills: go-http
---

## Briefing

The chart office needs a JSON observation ready to post to its collection. Create the request without actually sending it.

## Objective

Implement `observation(address string, item Forecast) (*http.Request, error)`. Marshal the supplied forecast and build a POST request containing those bytes. Set Content-Type to application/json. Return any encoding or request-construction error. Preserve the address.

## Concept

`json.Marshal` produces bytes. `bytes.NewReader(data)` exposes them as the io.Reader expected by `http.NewRequest`. Check both errors before you touch the request headers. The recipient uses Content-Type to interpret the body.

## Hints

1. Use http.MethodPost for the collection.
2. The payload is JSON even when all its fields are numbers or short strings.

## Starter: guided

```diff
-    req.Header.Set("Content-Type", "application/json")
+    // What did the encoder produce?
+    req.Header.Set("Content-Type", "text/plain")
```

## Starter: standard

```go
package main

import (
    "bytes"
    "encoding/json"
    "net/http"
)

type Forecast struct {
    Station string `json:"station"`
    WaveCM int `json:"wave_cm"`
}

func observation(address string, item Forecast) (*http.Request, error) {
    return nil, nil
}
```

## Starter: challenge

```go
package main

import (
    "bytes"
    "encoding/json"
    "net/http"
)

type Forecast struct {
    Station string `json:"station"`
    WaveCM int `json:"wave_cm"`
}
```

## Checks

```go
req, err := observation("https://bay.example/log",Forecast{Station:"S",WaveCM:13})
expect("POST request",err == nil && req.Method == "POST",true)
expect("Representation",req.Header.Get("Content-Type"),"application/json")
var body Forecast
decodeErr := json.NewDecoder(req.Body).Decode(&body)
req.Body.Close()
expect("Body values",decodeErr == nil && body.Station == "S" && body.WaveCM == 13,true)
```

## Hidden checks

```go
_, err := observation("https://bay.example/%zz",Forecast{})
expect("Invalid target",err != nil,true)
req, valid := observation("https://x.example/log?test=1",Forecast{Station:"M"})
expect("Complete address",valid == nil && req.URL.RequestURI() == "/log?test=1",true)
req.Body.Close()
```

## Solution

```go
package main

import (
    "bytes"
    "encoding/json"
    "net/http"
)

type Forecast struct {
    Station string `json:"station"`
    WaveCM int `json:"wave_cm"`
}

func observation(address string, item Forecast) (*http.Request, error) {
    data, err := json.Marshal(item)
    if err != nil {
        return nil, err
    }
    req, err := http.NewRequest(http.MethodPost, address, bytes.NewReader(data))
    if err != nil {
        return nil, err
    }
    req.Header.Set("Content-Type", "application/json")
    return req, nil
}
```

## Restored

The observation is encoded and ready to submit to the collection.
