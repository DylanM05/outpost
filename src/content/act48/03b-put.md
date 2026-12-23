---
id: tide-put
kind: code
language: go
title: Store a page safely
system: Sample cache
symbol: equipment
scene: tests
skills: go-cache
---

## Briefing

The guide and its refresh task can share a cache. Two independent field teams must never share the same map.

## Objective

Implement `(c *Cache) Put(id int, page Page, now int64)`. Store page under id with an expiration of now plus 60 seconds. Replace an existing entry for that ID and refresh its expiry. A zero-value Cache must work. Use the supplied mutex to protect map creation and writing. Treat stored pages as immutable.

## Concept

A map starts nil in a zero-value struct. Reading it is safe but assigning to it panics until you allocate it with make. A pointer receiver updates the original cache without copying its lock. Defer Unlock after taking the mutex so the initialization and assignment form one critical section.

## Hints

1. Use make(map[int]entry) only if the map is nil.
2. A lifetime is an interval. The Until field records an instant on the same clock as now.

## Starter: guided

```diff
-    c.entries[id] = entry{Page: page, Until: now + 60}
+    // When was this entry stored?
+    c.entries[id] = entry{Page: page, Until: 60}
```

## Starter: standard

```go
package main

import (
    "sync"
)

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

type entry struct {
    Page Page
    Until int64
}

type Cache struct {
    mu sync.Mutex
    entries map[int]entry
}

func (c *Cache) Put(id int, page Page, now int64) {
    // Initialize the map and store the page.
}
```

## Starter: challenge

```go
package main

import (
    "sync"
)

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

type entry struct {
    Page Page
    Until int64
}

type Cache struct {
    mu sync.Mutex
    entries map[int]entry
}
```

## Checks

```go
var c Cache
c.Put(1,Page{Site:"Bay"},0)
expect("First page",c.entries[1].Page.Site,"Bay")
c.Put(2,Page{Site:"Reef"},12)
expect("Later expiry",c.entries[2].Until,int64(72))
expect("Keep neighboring entries",len(c.entries),2)
```

## Hidden checks

```go
var c Cache
var other Cache
c.Put(4,Page{Site:"Old"},8)
c.Put(4,Page{Site:"New"},131)
expect("Replace",c.entries[4].Page.Site,"New")
expect("Refresh lifetime",c.entries[4].Until,int64(191))
expect("Separate cache",len(other.entries),0)
expect("Lock released",c.mu.TryLock(),true)

{
    held := &Cache{}
    held.mu.Lock()
    done := make(chan bool, 1)
    go func() { held.Put(1, Page{Site:"Bay"}, 0); done <- true }()
    for i := 0; i < 50; i++ {
        turn := make(chan bool)
        go func() { turn <- true }()
        <-turn
    }
    expect("Put waits while the lock is held", len(done), 0)
    held.mu.Unlock()
    <-done
}
```

## Solution

```go
package main

import (
    "sync"
)

type Specimen struct {
    ID string `json:"id"`
    Detail string `json:"detail"`
}

type Page struct {
    Site string `json:"site"`
    Finds []Specimen `json:"finds"`
}

type entry struct {
    Page Page
    Until int64
}

type Cache struct {
    mu sync.Mutex
    entries map[int]entry
}

func (c *Cache) Put(id int, page Page, now int64) {
    c.mu.Lock()
    defer c.mu.Unlock()
    if c.entries == nil {
        c.entries = make(map[int]entry)
    }
    c.entries[id] = entry{Page: page, Until: now + 60}
}
```

## Restored

A fresh guide can start with an empty cache and refresh individual sites.
