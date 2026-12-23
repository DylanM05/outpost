---
id: tide-sweep
kind: code
language: go
title: Clear stale sites
system: Sample cache
symbol: equipment
scene: tests
skills: go-cache
---

## Briefing

A team can leave the guide open all afternoon. Remove stale pages even if the operator never visits those sites again.

## Objective

Implement `(c *Cache) Sweep(now int64)`. Remove every entry whose expiration has been reached, keeping fresh entries unchanged. Hold the cache mutex for the entire scan. Repeated sweeps at the same time should have no further effect.

## Concept

Go allows you to delete the current key while ranging over a map. A complete sweep costs one visit per cached page. The guide can run a sweep during navigation. A server could run the same method periodically in a goroutine, provided it stops that goroutine at shutdown.

## Hints

1. Use a range loop over key and entry.
2. The stale test must agree with Get at the exact deadline.

## Starter: guided

```diff
-            delete(c.entries, id)
+            delete(c.entries, id)
+            // Can more than one page expire between sweeps?
+            return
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
    c.mu.Lock()
    defer c.mu.Unlock()
    if c.entries == nil {
        c.entries = make(map[int]entry)
    }
    c.entries[id] = entry{Page: page, Until: now + 60}
}

func (c *Cache) Sweep(now int64) {
    // Drop stale entries.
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

func (c *Cache) Put(id int, page Page, now int64) {
    c.mu.Lock()
    defer c.mu.Unlock()
    if c.entries == nil {
        c.entries = make(map[int]entry)
    }
    c.entries[id] = entry{Page: page, Until: now + 60}
}
```

## Checks

```go
var c Cache
c.Put(1,Page{Site:"A"},0)
c.Put(2,Page{Site:"B"},5)
c.Put(3,Page{Site:"C"},8)
c.Sweep(65)
expect("Remove every expired page in one sweep",len(c.entries),1)
expect("Fresh remains",c.entries[3].Page.Site,"C")
```

## Hidden checks

```go
var c Cache
c.Sweep(0)
c.Put(9,Page{Site:"D"},4)
c.Sweep(64)
expect("Remove a page at its deadline",len(c.entries),0)
c.Sweep(100)
expect("Repeat empty sweep",len(c.entries),0)
expect("Lock released",c.mu.TryLock(),true)

{
    held := &Cache{}
    held.mu.Lock()
    done := make(chan bool, 1)
    go func() { held.Sweep(0); done <- true }()
    for i := 0; i < 50; i++ {
        turn := make(chan bool)
        go func() { turn <- true }()
        <-turn
    }
    expect("Sweep waits while the lock is held", len(done), 0)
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

func (c *Cache) Sweep(now int64) {
    c.mu.Lock()
    defer c.mu.Unlock()
    for id, item := range c.entries {
        if now >= item.Until {
            delete(c.entries, id)
        }
    }
}
```

## Restored

Expired pages leave the cache even on a quiet stretch of coast.
