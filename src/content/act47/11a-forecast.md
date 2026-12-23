---
id: coast-forecast
kind: code
language: go
title: Collect the coastal forecast
system: Coastal forecast
symbol: controller
scene: tests
skills: go-client, go-urls, go-json, go-http
assessment: true
---

## Briefing

The skipper needs a reliable wave height for the next trip. An empty report once appeared on the board as calm water. Build the client that decides whether a number can be displayed.

## Objective

Complete `fetch`. It returns a wave height in centimetres and a nil error on success. On any failure return zero and a non-nil error.

1. The supplied origin is a trusted HTTPS base without a trailing slash. Build a GET to `/v1/stations/{station}` with station escaped as one segment. Add only a day query parameter, using Go’s standard query encoding. The station is a nonempty label other than a single or double dot.
2. Set Accept to application/json. Return construction errors and call the supplied send function exactly once for a valid request. Handle a transport error before reading the response.
3. Close the response body on every successful transport, even if later checks fail. Accept only status 200. For any other status include its number in the error.
4. Read at most 4097 bytes. Reject bodies over 4096 bytes, read errors and malformed JSON. Expect a single object with a nonnegative integer wave_cm. Ignore additional fields. Reject a missing or null height. Zero is a valid reading.

For example, the station `North/Bay` on day `high tide` should produce the target `/v1/stations/North%2FBay?day=high+tide`. A response of `{"wave_cm":42}` gives 42. After passing, download the local exercise to try the same code over a loopback HTTPS connection.

## Concept

A method value such as `client.Do` is a function you can pass to fetch. The mission supplies a local function that inspects your request and returns a controlled response. That makes a lost connection and a bad forecast reproducible.

A plain int field starts at zero. Decoding an object without that field would leave the zero intact. In the supplied Report, a pointer stays nil for absent or null data. A JSON zero supplies an actual pointer whose target is zero. Validate the pointer before dereferencing it.

## Hints

1. Construct the target one component at a time. Call send with a request, then arrange the close before inspecting the status.
2. Read one byte beyond the budget with a limited reader. Unmarshal the entire accepted body into a fresh Report so trailing documents are rejected.

## Starter

```go
package main

import (
    "encoding/json"
    "fmt"
    "io"
    "net/http"
    "net/url"
    "strings"
)

type Report struct {
    WaveCM *int `json:"wave_cm"`
}

// This local response is available for trying the client in the editor.
func reply(code int, text string) *http.Response {
    return &http.Response{StatusCode: code, Body: io.NopCloser(strings.NewReader(text))}
}


func fetch(send func(*http.Request) (*http.Response, error), origin, station, day string) (int, error) {
    // Build the request, send it, then validate the reply.
    return 0, fmt.Errorf("forecast unavailable")
}
```

## Checks

```go
calls := 0
target := ""
media := ""
send := func(req *http.Request) (*http.Response,error) {
    calls++
    target = req.Method + " " + req.URL.String()
    media = req.Header.Get("Accept")
    return reply(200, `{"wave_cm":42,"unit":"cm"}`),nil
}
height, err := fetch(send,"https://bay.example","North/Bay","high tide")
expect("Forecast", err == nil && height == 42, true)
expect("One GET",calls,1)
expect("Escaped target",target,"GET https://bay.example/v1/stations/North%2FBay?day=high+tide")
expect("Requested JSON",media,"application/json")
read := func(code int,text string) (int,error) {
    return fetch(func(req *http.Request) (*http.Response,error) {
        return reply(code,text),nil
    },"https://bay.example","C","1")
}
zero, calm := read(200,`{"wave_cm":0}`)
expect("Calm water",zero == 0 && calm == nil,true)
_, missing := read(200,`{}`)
expect("Missing measurement",missing != nil,true)
_, bad := read(503,`{"wave_cm":2}`)
expect("Status before payload",bad != nil && strings.Contains(bad.Error(),"503"),true)
```

## Hidden checks

```go
checkText := func(text string) bool {
    n, err := fetch(func(req *http.Request) (*http.Response,error) {
        return reply(200,text),nil
    },"https://bay.example","A","2")
    return n == 0 && err != nil
}
expect("No null or negative heights",checkText(`{"wave_cm":null}`) && checkText(`{"wave_cm":-1}`),true)
expect("Require one document",checkText(`{"wave_cm":9}{}`) && checkText(""),true)
expect("Require integer",checkText(`{"wave_cm":"5"}`) && checkText(`{"wave_cm":1.2}`),true)
valid := `{"wave_cm":8}`
limit := valid + strings.Repeat(" ",4096-len(valid))
exact := func(req *http.Request) (*http.Response,error) { return reply(200,limit),nil }
exactHeight, exactErr := fetch(exact,"https://bay.example","A","1")
expect("Exact limit",exactErr == nil && exactHeight == 8,true)
reader := strings.NewReader(limit + strings.Repeat(" ",100))
send := func(req *http.Request) (*http.Response,error) {
    return &http.Response{StatusCode:200,Body:io.NopCloser(reader)},nil
}
n, err := fetch(send,"https://sea.example","E","3")
expect("Payload budget",n == 0 && err != nil && reader.Len() >= 99,true)
offline := func(req *http.Request) (*http.Response,error) {return nil,opFmt.Errorf("link down")}
_, lost := fetch(offline,"https://bay.example","N","0")
expect("Offline",lost != nil,true)
closed := func(status int) bool {
    r, w := io.Pipe()
    w.Close()
    send := func(req *http.Request) (*http.Response,error) {
        return &http.Response{StatusCode:status,Body:r},nil
    }
    _, err := fetch(send,"https://bay.example","Z","4")
    _, after := r.Read(make([]byte,1))
    return err != nil && after == io.ErrClosedPipe
}
expect("Close on decoding and status failures",closed(200) && closed(404),true)
called := false
invalid := func(req *http.Request) (*http.Response,error) {
    called = true
    return reply(200,valid),nil
}
_, invalidErr := fetch(invalid,"https://bad%xx","W","3")
expect("Construction error",!called && invalidErr != nil,true)

cutBody, cutSource := io.Pipe()
go func() {
    cutSource.Write([]byte(valid))
    cutSource.CloseWithError(opFmt.Errorf("link lost"))
}()
cut, cutErr := fetch(func(req *http.Request) (*http.Response,error) {
    return &http.Response{StatusCode:200,Body:cutBody},nil
},"https://bay.example","A","1")
expect("Read failure after a complete object",cut == 0 && cutErr != nil,true)
```

## Solution

```go
package main

import (
    "encoding/json"
    "fmt"
    "io"
    "net/http"
    "net/url"
    "strings"
)

type Report struct {
    WaveCM *int `json:"wave_cm"`
}

// This local response is available for trying the client in the editor.
func reply(code int, text string) *http.Response {
    return &http.Response{StatusCode: code, Body: io.NopCloser(strings.NewReader(text))}
}


func fetch(send func(*http.Request) (*http.Response, error), origin, station, day string) (int, error) {
    query := url.Values{}
    query.Set("day", day)
    address := origin + "/v1/stations/" + url.PathEscape(station) + "?" + query.Encode()
    req, err := http.NewRequest(http.MethodGet, address, nil)
    if err != nil {
        return 0, err
    }
    req.Header.Set("Accept", "application/json")
    resp, err := send(req)
    if err != nil {
        return 0, err
    }
    defer resp.Body.Close()
    if resp.StatusCode != http.StatusOK {
        return 0, fmt.Errorf("HTTP %d", resp.StatusCode)
    }
    data, err := io.ReadAll(io.LimitReader(resp.Body, 4097))
    if err != nil {
        return 0, err
    }
    if len(data) > 4096 {
        return 0, fmt.Errorf("forecast too large")
    }
    var report Report
    if err := json.Unmarshal(data, &report); err != nil {
        return 0, err
    }
    if report.WaveCM == nil || *report.WaveCM < 0 {
        return 0, fmt.Errorf("missing or negative height")
    }
    return *report.WaveCM, nil
}
```

## Restored

The coastal relay can distinguish a real zero from a missing forecast. Try the local HTTPS exercise in your Dossier.
