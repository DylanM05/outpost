---
id: tide-survey
kind: code
language: go
title: Lead a low tide survey
system: Low tide survey
symbol: controller
scene: shore
skills: go-repl, go-cache, go-guide
assessment: true
---

## Briefing

The survey crew needs one field guide that works across the whole shoreline. Connect the command loop, the cached site loader and a journal that lasts for one expedition.

## Objective

Finish the execute function near the top of `guide`. The command parser, page loader and journal helpers you built are supplied below it. Start on site 1 with an empty journal. Use the provided load function whenever a command needs site data.

1. For invalid commands return `usage` without loading anything. Return the supplied help string for help and the formatted journal for journal. These two commands also work offline. The outer loop already skips blanks and stops at quit.
2. Use navigate for list, next and prev. Return the formatted page. A failed load returns `unavailable` without changing position. At either boundary show the current site.
3. For inspect ID and save ID, load the current site. On failure return `unavailable`. An absent specimen returns `not here`. Inspect returns just the detail text. Save uses note to keep the first site and returns `saved ID` or `known ID`.
4. Keep the supplied cache, clock and loop. One successful site fetch lasts 60 seconds. Every invocation of guide starts its own session and sends one line per command to out.

Pass the visible checks to try commands in the Field guide panel. On smaller screens select the Field guide tab. Each site lookup advances the in-game clock by one second. The desktop edition uses elapsed time. The Dossier download includes a local HTTPS service with three survey sites.

## Concept

A command handler closes over a shared position, journal and cache. Keep those variables inside guide so two crews can run separate sessions. Validate commands before reading a second token. Return early for offline operations. Separate the decision to change sites from the decision to record a specimen.

Try `list`, `inspect limpet`, `save limpet`, `next` and `journal`. The journal should still remember the original site after you move.

## Hints

1. Use valid first, then handle help, journal and the three navigation verbs before accessing args[1].
2. The same load and find steps serve both specimen commands. Inspect reads the detail. Only save should call note.

## Starter

```go
package main

import (
    "bufio"
    "encoding/json"
    "fmt"
    "io"
    "net/http"
    "sort"
    "strings"
    "sync"
)

const help = "list | next | prev | inspect ID | save ID | journal | quit"

func guide(in io.Reader, out io.Writer, total int, fetch func(int) ([]byte, error), now func() int64) error {
    current := 1
    book := make(map[string]string)
    var cache Cache
    load := func(id int) (Page, error) {
        stamp := now()
        cache.Sweep(stamp)
        return cache.Load(id, stamp, fetch)
    }
    execute := func(args []string) string {
        // Route this command using the supplied helpers.
        return "usage"
    }
    return run(in, out, execute)
}

// Helpers from the previous missions
func words(line string) []string {
    return strings.Fields(strings.ToLower(line))
}

func run(in io.Reader, out io.Writer, execute func([]string) string) error {
    scanner := bufio.NewScanner(in)
    for scanner.Scan() {
        tokens := words(scanner.Text())
        if len(tokens) == 0 {
            continue
        }
        if len(tokens) == 1 && tokens[0] == "quit" {
            return nil
        }
        if _, err := fmt.Fprintln(out, execute(tokens)); err != nil {
            return err
        }
    }
    return scanner.Err()
}

func valid(args []string) bool {
    if len(args) == 0 {
        return false
    }
    switch args[0] {
    case "list", "next", "prev", "journal", "help":
        return len(args) == 1
    case "inspect", "save":
        return len(args) == 2
    }
    return false
}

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

func find(p Page, id string) (Specimen, bool) {
    for _, item := range p.Finds {
        if item.ID == id {
            return item, true
        }
    }
    return Specimen{}, false
}

func note(book map[string]string, site string, item Specimen) string {
    if _, exists := book[item.ID]; exists {
        return "known " + item.ID
    }
    book[item.ID] = site
    return "saved " + item.ID
}

func journal(book map[string]string) string {
    ids := make([]string, 0, len(book))
    for id := range book {
        ids = append(ids, id)
    }
    if len(ids) == 0 {
        return "empty"
    }
    sort.Strings(ids)
    entries := make([]string, 0, len(ids))
    for _, id := range ids {
        entries = append(entries, id+"@"+book[id])
    }
    return strings.Join(entries, ", ")
}

func destination(current, total int, verb string) int {
    if verb == "next" && current < total {
        return current + 1
    }
    if verb == "prev" && current > 1 {
        return current - 1
    }
    return current
}

func list(p Page) string {
    ids := make([]string, 0, len(p.Finds))
    for _, item := range p.Finds {
        ids = append(ids, item.ID)
    }
    if len(ids) == 0 {
        return p.Site + " | none"
    }
    return p.Site + " | " + strings.Join(ids, ", ")
}

func navigate(current *int, total int, verb string, load func(int) (Page, error)) string {
    target := destination(*current, total, verb)
    p, err := load(target)
    if err != nil {
        return "unavailable"
    }
    *current = target
    return list(p)
}

func download(send func(*http.Request) (*http.Response, error), origin string, id int) ([]byte, error) {
    req, err := http.NewRequest(http.MethodGet, fmt.Sprintf("%s/sites/%d", origin, id), nil)
    if err != nil {
        return nil, err
    }
    resp, err := send(req)
    if err != nil {
        return nil, err
    }
    defer resp.Body.Close()
    if resp.StatusCode != http.StatusOK {
        return nil, fmt.Errorf("site status %d", resp.StatusCode)
    }
    return io.ReadAll(resp.Body)
}
```

## Checks

```go
calls := 0
fetch := func(id int) ([]byte,error) {
    calls++
    if id == 1 {
        return []byte(`{"site":"Cove","finds":[{"id":"crab","detail":"Red shell"},{"id":"eel","detail":"Ribbon body"}]}`),nil
    }
    return []byte(`{"site":"Pier","finds":[{"id":"eel","detail":"Under dock"}]}`),nil
}
var out strings.Builder
err := guide(strings.NewReader("List\n inspect CRAB\nsave eel\nnext\nsave eel\ninspect crab\njournal\nquit\nlist\n"), &out, 2, fetch, func() int64 {return 7})
expect("Clean exit",err == nil,true)
expect("Explore and revisit",out.String(),"Cove | crab, eel\nRed shell\nsaved eel\nPier | eel\nknown eel\nnot here\neel@Cove\n")
expect("One download per visited site",calls,2)
calls = 0
var local strings.Builder
guide(strings.NewReader("help\nsave\n\nwhat\njournal\nquit"),&local,2,fetch,func() int64{return 1})
expect("Offline commands",local.String(),help+"\nusage\nusage\nempty\n")
expect("No speculative calls",calls,0)
```

## Hidden checks

```go
attempts := []int{}
failOnce := func(id int) ([]byte,error) {
    attempts = append(attempts,id)
    if len(attempts) == 1 { return nil,fmt.Errorf("offline") }
    return []byte(fmt.Sprintf(`{"site":"Pool%d","finds":[]}`,id)),nil
}
var retry strings.Builder
guide(strings.NewReader("next\nnext\nnext\nprev\nlist\n"),&retry,3,failOnce,func() int64{return 0})
expect("Retry failed destination",attempts,[]int{2,2,3})
expect("Return to cached page",retry.String(),"unavailable\nPool2 | none\nPool3 | none\nPool2 | none\nPool2 | none\n")
clock := int64(-30)
count := 0
now := func() int64 {clock += 30; return clock}
sample := func(id int) ([]byte,error) {
    count++
    return []byte(`{"site":"Shelf","finds":[{"id":"ray","detail":"Spotted"}]}`),nil
}
var log strings.Builder
guide(strings.NewReader("inspect ray\nsave shell\nsave ray\njournal\n"),&log,1,sample,now)
expect("Expiry on the minute",count,2)
expect("Only save a known ID",log.String(),"Spotted\nnot here\nsaved ray\nray@Shelf\n")
var empty strings.Builder
guide(strings.NewReader("journal\ninspect x\nsave x\njournal"),&empty,1,func(id int)([]byte,error){ return nil,fmt.Errorf("down") },now)
expect("New crew and lost connection",empty.String(),"empty\nunavailable\nunavailable\nempty\n")
```

## Solution

```go
package main

import (
    "bufio"
    "encoding/json"
    "fmt"
    "io"
    "net/http"
    "sort"
    "strings"
    "sync"
)

const help = "list | next | prev | inspect ID | save ID | journal | quit"

func guide(in io.Reader, out io.Writer, total int, fetch func(int) ([]byte, error), now func() int64) error {
    current := 1
    book := make(map[string]string)
    var cache Cache
    load := func(id int) (Page, error) {
        stamp := now()
        cache.Sweep(stamp)
        return cache.Load(id, stamp, fetch)
    }
    execute := func(args []string) string {
        if !valid(args) {
            return "usage"
        }
        switch args[0] {
        case "help":
            return help
        case "journal":
            return journal(book)
        case "list", "next", "prev":
            return navigate(&current, total, args[0], load)
        }
        p, err := load(current)
        if err != nil {
            return "unavailable"
        }
        item, ok := find(p, args[1])
        if !ok {
            return "not here"
        }
        if args[0] == "inspect" {
            return item.Detail
        }
        return note(book, p.Site, item)
    }
    return run(in, out, execute)
}

// Helpers from the previous missions
func words(line string) []string {
    return strings.Fields(strings.ToLower(line))
}

func run(in io.Reader, out io.Writer, execute func([]string) string) error {
    scanner := bufio.NewScanner(in)
    for scanner.Scan() {
        tokens := words(scanner.Text())
        if len(tokens) == 0 {
            continue
        }
        if len(tokens) == 1 && tokens[0] == "quit" {
            return nil
        }
        if _, err := fmt.Fprintln(out, execute(tokens)); err != nil {
            return err
        }
    }
    return scanner.Err()
}

func valid(args []string) bool {
    if len(args) == 0 {
        return false
    }
    switch args[0] {
    case "list", "next", "prev", "journal", "help":
        return len(args) == 1
    case "inspect", "save":
        return len(args) == 2
    }
    return false
}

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

func find(p Page, id string) (Specimen, bool) {
    for _, item := range p.Finds {
        if item.ID == id {
            return item, true
        }
    }
    return Specimen{}, false
}

func note(book map[string]string, site string, item Specimen) string {
    if _, exists := book[item.ID]; exists {
        return "known " + item.ID
    }
    book[item.ID] = site
    return "saved " + item.ID
}

func journal(book map[string]string) string {
    ids := make([]string, 0, len(book))
    for id := range book {
        ids = append(ids, id)
    }
    if len(ids) == 0 {
        return "empty"
    }
    sort.Strings(ids)
    entries := make([]string, 0, len(ids))
    for _, id := range ids {
        entries = append(entries, id+"@"+book[id])
    }
    return strings.Join(entries, ", ")
}

func destination(current, total int, verb string) int {
    if verb == "next" && current < total {
        return current + 1
    }
    if verb == "prev" && current > 1 {
        return current - 1
    }
    return current
}

func list(p Page) string {
    ids := make([]string, 0, len(p.Finds))
    for _, item := range p.Finds {
        ids = append(ids, item.ID)
    }
    if len(ids) == 0 {
        return p.Site + " | none"
    }
    return p.Site + " | " + strings.Join(ids, ", ")
}

func navigate(current *int, total int, verb string, load func(int) (Page, error)) string {
    target := destination(*current, total, verb)
    p, err := load(target)
    if err != nil {
        return "unavailable"
    }
    *current = target
    return list(p)
}

func download(send func(*http.Request) (*http.Response, error), origin string, id int) ([]byte, error) {
    req, err := http.NewRequest(http.MethodGet, fmt.Sprintf("%s/sites/%d", origin, id), nil)
    if err != nil {
        return nil, err
    }
    resp, err := send(req)
    if err != nil {
        return nil, err
    }
    defer resp.Body.Close()
    if resp.StatusCode != http.StatusOK {
        return nil, fmt.Errorf("site status %d", resp.StatusCode)
    }
    return io.ReadAll(resp.Body)
}
```

## Restored

The field guide can navigate the shore, survive a dropped connection and keep a journal of first sightings. Try another route in the console or run the downloaded program locally.
