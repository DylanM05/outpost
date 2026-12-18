---
id: tide-load
kind: code
language: go
title: Fetch only on a miss
system: Sample cache
symbol: equipment
scene: tests
skills: go-cache
---

## Briefing

The shore radio is slow. Two visits to the same site should use one download while the first result remains fresh.

## Objective

Implement `(c *Cache) Load(id int, now int64, fetch func(int) ([]byte, error)) (Page, error)`. Use the supplied Get, Put and decode. On a cache hit return the page without fetching. On a miss call fetch once with id, decode the returned bytes, and store only a valid page. Return a non-nil error for a failed fetch or decode. Retry on the next request after either failure.

## Concept

This strategy is called cache-aside. A reader checks the cache before loading an absent page. Put and Get each own their critical section. Do not hold the mutex during a network request or take it a second time around those helpers. Concurrent misses may make separate requests, but each completed entry is stored safely.

## Hints

1. Use the success flag from Get for an early return.
2. The write belongs after both the transport and decoding checks.

## Starter: guided

```diff
-    c.Put(id, page, now)
+    // How will the next visit find this page?
+    // No cache write yet.
```

## Starter: standard

```go
package main

import (
    "encoding/json"
    "fmt"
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

func (c *Cache) Sweep(now int64) {
    c.mu.Lock()
    defer c.mu.Unlock()
    for id, item := range c.entries {
        if now >= item.Until {
            delete(c.entries, id)
        }
    }
}

func decode(data []byte) (Page, error) {
    var page Page
    if err := json.Unmarshal(data, &page); err != nil {
        return Page{}, err
    }
    if page.Site == "" || page.Finds == nil {
        return Page{}, fmt.Errorf("incomplete site")
    }
    return page, nil
}

func (c *Cache) Load(id int, now int64, fetch func(int) ([]byte, error)) (Page, error) {
    return Page{}, fmt.Errorf("unavailable")
}
```

## Starter: challenge

```go
package main

import (
    "encoding/json"
    "fmt"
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

func (c *Cache) Sweep(now int64) {
    c.mu.Lock()
    defer c.mu.Unlock()
    for id, item := range c.entries {
        if now >= item.Until {
            delete(c.entries, id)
        }
    }
}

func decode(data []byte) (Page, error) {
    var page Page
    if err := json.Unmarshal(data, &page); err != nil {
        return Page{}, err
    }
    if page.Site == "" || page.Finds == nil {
        return Page{}, fmt.Errorf("incomplete site")
    }
    return page, nil
}
```

## Checks

```go
calls := 0
fetch := func(id int) ([]byte,error) {
    calls++
    return []byte(`{"site":"Reef","finds":[]}`),nil
}
var c Cache
p, err := c.Load(2,0,fetch)
expect("First visit",err == nil && p.Site == "Reef",true)
c.Load(2,59,fetch)
expect("Repeat visit reuses data",calls,1)
before := calls
c.Load(2,60,fetch)
expect("Refresh expired page",calls-before,1)
```

## Hidden checks

```go
var c Cache
attempt := 0
fetch := func(id int) ([]byte,error) {
    attempt++
    if attempt == 1 { return nil,fmt.Errorf("offline") }
    if attempt == 2 { return []byte("bad"),nil }
    return []byte(fmt.Sprintf(`{"site":"Bay%d","finds":[]}`, id)),nil
}
_, first := c.Load(1,0,fetch)
_, second := c.Load(1,1,fetch)
third, err := c.Load(1,2,fetch)
other, nextErr := c.Load(2,3,fetch)
expect("Retry both failures",first != nil && second != nil && err == nil && third.Site == "Bay1",true)
expect("Independent keys",nextErr == nil && other.Site == "Bay2" && attempt == 4,true)
```

## Solution

```go
package main

import (
    "encoding/json"
    "fmt"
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

func (c *Cache) Sweep(now int64) {
    c.mu.Lock()
    defer c.mu.Unlock()
    for id, item := range c.entries {
        if now >= item.Until {
            delete(c.entries, id)
        }
    }
}

func decode(data []byte) (Page, error) {
    var page Page
    if err := json.Unmarshal(data, &page); err != nil {
        return Page{}, err
    }
    if page.Site == "" || page.Finds == nil {
        return Page{}, fmt.Errorf("incomplete site")
    }
    return page, nil
}

func (c *Cache) Load(id int, now int64, fetch func(int) ([]byte, error)) (Page, error) {
    if page, ok := c.Get(id, now); ok {
        return page, nil
    }
    data, err := fetch(id)
    if err != nil {
        return Page{}, err
    }
    page, err := decode(data)
    if err != nil {
        return Page{}, err
    }
    c.Put(id, page, now)
    return page, nil
}
```

## Restored

The guide reuses recent surveys and retries failures without caching bad data.
