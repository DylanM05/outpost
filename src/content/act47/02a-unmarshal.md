---
id: coast-unmarshal
kind: code
language: go
title: Decode a wave forecast
system: Forecast codec
symbol: instrument
scene: tests
skills: go-json
---

## Briefing

The service names its wave height field wave_cm. The Go client uses a different spelling.

## Objective

Implement `decode(data []byte) (Forecast, error)`. Decode one JSON object using the supplied Forecast type. Return the populated struct and any unmarshal error. Ignore unknown fields. A malformed document or a string in wave_cm must produce an error.

## Concept

Only exported struct fields are visible to encoding/json. A struct tag maps the exported field to a wire key. Declare a zero value and pass its address to `json.Unmarshal(data, &value)` so the decoder can populate it. Unlike a missing key, a field with an incompatible type gives an error.

## Hints

1. Use a pointer to the local Forecast variable.
2. Do not hide an error just because part of the object decoded.

## Starter: guided

```diff
-        return Forecast{}, err
+        // How can the caller distinguish a bad document?
+        return Forecast{}, nil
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

func decode(data []byte) (Forecast, error) {
    var result Forecast
    return result, nil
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
item, err := decode([]byte(`{"station":"West","wave_cm":17,"tide":true}`))
expect("Forecast fields", err == nil && item.Station == "West" && item.WaveCM == 17,true)
_, wrong := decode([]byte(`{"wave_cm":"high"}`))
expect("Type mismatch", wrong != nil,true)
```

## Hidden checks

```go
_, bad := decode([]byte(`{"station":`))
expect("Truncated object",bad != nil,true)
item, err := decode([]byte(`{"station":"Étoile"}`))
expect("Absent number",err == nil && item.Station == "Étoile" && item.WaveCM == 0,true)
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

func decode(data []byte) (Forecast, error) {
    var result Forecast
    err := json.Unmarshal(data, &result)
    if err != nil {
        return Forecast{}, err
    }
    return result, nil
}
```

## Restored

JSON readings now have named Go fields and visible decoding failures.
