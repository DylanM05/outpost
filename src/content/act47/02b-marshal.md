---
id: coast-marshal
kind: code
language: go
title: Encode an observation
system: Forecast codec
symbol: instrument
scene: tests
skills: go-json
---

## Briefing

The harbor writes observations back to the forecast service. A zero wave height must be sent explicitly.

## Objective

Implement `encode(item Forecast) ([]byte, error)`. Marshal the supplied Forecast to compact JSON with exactly the keys station and wave_cm, in struct order. Use Go’s default escaping. Preserve a height of zero. Return the encoded bytes and error.

## Concept

`json.Marshal(value)` uses struct field tags in both directions. It quotes strings, escapes embedded special characters and keeps numbers numeric. An omitempty option would drop a zero value. Converting the result to a string is useful when inspecting the exact wire format.

## Hints

1. Pass the whole struct to Marshal.
2. Do not substitute a label when the station is already present.

## Starter: guided

```diff
-    return json.Marshal(item)
+    // Which measurement was left out?
+    return json.Marshal(Forecast{Station: item.Station})
```

## Starter: standard

```go
package main

import (
    "encoding/json"
)

type Forecast struct {
    Station string `json:"station"`
    WaveCM int `json:"wave_cm"`
}

func encode(item Forecast) ([]byte, error) {
    return nil, nil
}
```

## Starter: challenge

```go
package main

import (
    "encoding/json"
)

type Forecast struct {
    Station string `json:"station"`
    WaveCM int `json:"wave_cm"`
}
```

## Checks

```go
a, firstErr := encode(Forecast{Station:"A",WaveCM:0})
expect("Calm water", firstErr == nil && string(a) == `{"station":"A","wave_cm":0}`,true)
b, _ := encode(Forecast{Station:"Bay",WaveCM:37})
expect("Measured waves",string(b),`{"station":"Bay","wave_cm":37}`)
```

## Hidden checks

```go
out, err := encode(Forecast{Station:`Pier "B"`,WaveCM:7})
expect("Quotes",err == nil && string(out) == `{"station":"Pier \"B\"","wave_cm":7}`, true)
```

## Solution

```go
package main

import (
    "encoding/json"
)

type Forecast struct {
    Station string `json:"station"`
    WaveCM int `json:"wave_cm"`
}

func encode(item Forecast) ([]byte, error) {
    return json.Marshal(item)
}
```

## Restored

The client can send real observations, including calm seas.
