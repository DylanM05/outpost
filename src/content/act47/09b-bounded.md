---
id: coast-bounded
kind: code
language: go
title: Bound a response read
system: Response monitor
symbol: controller
scene: tests
skills: go-client
---

## Briefing

The forecast client has a byte budget. A truncated message can look plausible if it happens to end just before a second JSON value.

## Objective

Implement `readBody(body io.Reader, limit int64) ([]byte, error)`. Read at most limit plus one bytes. If there are more than limit bytes, return nil and a non-nil error. Return nil and the read error on a failed read. Otherwise return the whole payload and nil. The limit is between 0 and 65536. The caller closes the reader.

## Concept

`io.LimitReader(body, n)` presents at most n bytes to `io.ReadAll`. Reading only the budget leaves no way to distinguish an exact fit from an oversized response. One extra byte is enough evidence. Convert len(data) to int64 before comparing. Create an error with `fmt.Errorf("forecast too large")`.

## Hints

1. Wrap the reader before calling ReadAll so a large response never has to fit in memory.
2. If the first four bytes fit, which byte tells you whether the message is longer than four?

## Starter: guided

```diff
-    data, err := io.ReadAll(io.LimitReader(body, limit+1))
+    // Did the reader leave room to detect overflow?
+    data, err := io.ReadAll(io.LimitReader(body, limit))
```

## Starter: standard

```go
package main

import (
    "fmt"
    "io"
    "strings"
)

// Input fixtures used by the diagnostics panel.
func sample(text string) io.Reader { return strings.NewReader(text) }

type brokenReader struct{}

func (brokenReader) Read(p []byte) (int, error) {
    return 0, fmt.Errorf("lost connection")
}

func readBody(body io.Reader, limit int64) ([]byte, error) {
    return nil, nil
}
```

## Starter: challenge

```go
package main

import (
    "fmt"
    "io"
    "strings"
)

// Input fixtures used by the diagnostics panel.
func sample(text string) io.Reader { return strings.NewReader(text) }

type brokenReader struct{}

func (brokenReader) Read(p []byte) (int, error) {
    return 0, fmt.Errorf("lost connection")
}
```

## Checks

```go
data, err := readBody(sample("wave"),4)
expect("Exact fit",err == nil && string(data) == "wave",true)
large, bad := readBody(sample("waves"),4)
expect("One byte too many",large == nil && bad != nil,true)
```

## Hidden checks

```go
reader := strings.NewReader("0123456789")
_, err := readBody(reader,2)
expect("Bounded read",err != nil && reader.Len() >= 7,true)
empty, ok := readBody(sample(""),0)
expect("Empty response",ok == nil && len(empty) == 0,true)
_, full := readBody(sample("é"),1)
expect("Bytes rather than characters",full != nil,true)
failed, streamError := readBody(io.LimitReader(brokenReader{},4),4)
expect("Propagate read failure",streamError != nil && failed == nil,true)
```

## Solution

```go
package main

import (
    "fmt"
    "io"
    "strings"
)

// Input fixtures used by the diagnostics panel.
func sample(text string) io.Reader { return strings.NewReader(text) }

type brokenReader struct{}

func (brokenReader) Read(p []byte) (int, error) {
    return 0, fmt.Errorf("lost connection")
}

func readBody(body io.Reader, limit int64) ([]byte, error) {
    data, err := io.ReadAll(io.LimitReader(body, limit+1))
    if err != nil {
        return nil, err
    }
    if int64(len(data)) > limit {
        return nil, fmt.Errorf("forecast too large")
    }
    return data, nil
}
```

## Restored

The client can reject a large message without reading the whole stream.
