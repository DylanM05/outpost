---
id: tide-age
kind: predict
language: go
title: Read an expiry clock
system: Sample cache
symbol: equipment
scene: console
skills: go-cache, reading-code
---

## Briefing

The survey feed updates every minute. The field guide keeps a copy of a page for that long to avoid contacting the shore office twice.

## Objective

Calculate the deadline once and compare each clock reading with it. Type each line exactly as it prints.

## Concept

A cache keeps an earlier result under a key so another request can reuse it. The time to live, or TTL, limits how long that result is fresh. Write the expiration time when storing the entry. Treat the expiration instant itself as stale. Injecting the current time as a number lets you test boundaries without waiting a minute.

## Hints

1. Work out the expiration instant by adding the TTL to the start time.
2. The strict comparison excludes the exact expiration instant.

## Program

```go
package main

import "fmt"

func main() {
    stored := 45
    expires := stored + 60
    for _, now := range []int{45, 104, 105, 106} {
        fmt.Println(now, now < expires)
    }
}
```

## Output

```text
45 true
104 true
105 false
106 false
```

## Restored

The ranger can predict exactly when a reading will need a refresh.
