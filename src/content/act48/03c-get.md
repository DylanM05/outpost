---
id: tide-get
kind: code
language: go
title: Read a fresh cached page
system: Sample cache
symbol: equipment
scene: tests
skills: go-cache
---

## Briefing

A second scan should be quick, but repeatedly reading the same site must never extend the life of an old forecast.

## Objective

Implement `(c *Cache) Get(id int, now int64) (Page, bool)`. Under the supplied lock, return the stored page and true if the key exists and now is strictly before its expiration. Otherwise return Page{} and false. Do not refresh or remove entries. Callers treat pages as read-only.

## Concept

Reading a map that other goroutines can update requires synchronization too. Use `item, ok := c.entries[id]`. The boolean indicates whether the key exists. It says nothing about freshness, so compare the time separately.

## Hints

1. Lock before the first map access.
2. The expiration instant itself is already stale.

## Starter: guided

```diff
-    if !ok || now >= item.Until {
+    // Does a page live through its expiration second?
+    if !ok || now > item.Until {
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

func (c *Cache) Get(id int, now int64) (Page, bool) {
    return Page{}, false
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
c.Put(1,Page{Site:"Pier"},10)
p, ok := c.Get(1,69)
expect("One second left",ok && p.Site == "Pier",true)
_, stale := c.Get(1,70)
expect("Exactly expired",stale,false)
_, missing := c.Get(2,11)
expect("Different key",missing,false)
```

## Hidden checks

```go
var c Cache
p, found := c.Get(3,0)
expect("Empty cache",!found && p.Site == "",true)
c.Put(3,Page{Site:"Sand"},70)
_, fresh := c.Get(3,120)
_, expired := c.Get(3,140)
expect("No sliding window",fresh && !expired && c.entries[3].Until == 130,true)
expect("Lock released",c.mu.TryLock(),true)

{
    held := &Cache{}
    held.mu.Lock()
    done := make(chan bool, 1)
    go func() { held.Get(1, 0); done <- true }()
    for i := 0; i < 50; i++ {
        turn := make(chan bool)
        go func() { turn <- true }()
        <-turn
    }
    expect("Get waits while the lock is held", len(done), 0)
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

func (c *Cache) Get(id int, now int64) (Page, bool) {
    c.mu.Lock()
    defer c.mu.Unlock()
    item, ok := c.entries[id]
    if !ok || now >= item.Until {
        return Page{}, false
    }
    return item.Page, true
}
```

## Restored

Fresh pages return immediately while an expired entry signals a miss.
