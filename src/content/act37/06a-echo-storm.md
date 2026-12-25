---
id: go-echo-storm
kind: code
language: go
title: Route each emergency once
system: Signal audit
symbol: controller
scene: tests
skills: go-channels, go-sync, go-states
assessment: true
---

## Briefing

Both relay towers repeat urgent messages after a storm. The dispatch crew needs the earliest real alert for each station. While the crew processes those alerts, two consoles can try to claim the same station.

## Objective

Keep the provided `Kind` constants, `Notice` and `Desk`. Implement both operations.

1. `func urgent(in <-chan Notice) []string` reads through channel closure and returns the station names of all `Alarm` notices in arrival order. Skip blank names (the empty string), ordinary `Report` messages, unknown kinds and later alarms from a station already listed. The first ordinary report must never suppress a later alarm. Return a non-nil empty slice if there are no alarms.
2. `func (d *Desk) Claim(station string) bool` lets one operator claim a nonempty station name. The first claim succeeds and later attempts fail. Each desk has separate state and works without initialization. Protect the shared map with the supplied mutex, including when creating it. Two simultaneous callers for one station must see exactly one success.

Station names are case-sensitive. A sender will close each input. Keep the two operations independent.

## Concept

The receiver owns the order of arrival, so it can build its own list and membership map without sharing them. The claims table serves multiple callers. Its lookup and write belong together inside the critical section. If you release a lock between them, both callers can observe the same available station.

## Hints

1. Accept only alarm messages with a name before checking for duplicates.
2. Allocate the desk map on first use while holding the mutex.
3. Use a pointer receiver so each claim reaches the same lock and the same map.

## Starter

```go
package main

import "sync"

type Kind int
const (
    Report Kind = iota
    Alarm
)

type Notice struct { Station string; Kind Kind }
type Desk struct {
    mu sync.Mutex
    claimed map[string]bool
}

func urgent(in <-chan Notice) []string {
    return []string{}
}

func (d *Desk) Claim(station string) bool {
    return false
}
```

## Checks

```go
in := make(chan Notice, 5)
in <- Notice{"Ridge", Report}
in <- Notice{"West", Alarm}
in <- Notice{"", Alarm}
in <- Notice{"Ridge", Alarm}
in <- Notice{"West", Alarm}
close(in)
expect("First alarms in radio order", urgent(in), []string{"West","Ridge"})
desk := &Desk{}
expect("First operator claims West", desk.Claim("West"), true)
expect("Second operator cannot claim West", desk.Claim("West"), false)
expect("A separate station is available", desk.Claim("Ridge"), true)
```

## Hidden checks

```go
in := make(chan Notice)
go func() {
    in <- Notice{"East", Kind(8)}
    in <- Notice{"E", Alarm}
    in <- Notice{"e", Alarm}
    close(in)
}()
expect("Ignore unknown kinds and preserve case", urgent(in), []string{"E","e"})
empty := make(chan Notice)
close(empty)
expect("Quiet night", urgent(empty), []string{})
d := &Desk{}
expect("Empty station", d.Claim(""), false)
expect("Desks have independent queues", d.Claim("West"), true)
results := make(chan bool, 8)
for i := 0; i < 8; i++ {
    go func() { results <- d.Claim("Lake") }()
}
won := 0
for i := 0; i < 8; i++ {
    if <-results { won++ }
}
expect("Only one operator gets Lake", won, 1)
expect("Other names are still available", d.Claim("lake"), true)

{
    held := &Desk{}
    held.mu.Lock()
    done := make(chan bool, 1)
    go func() { held.Claim("West"); done <- true }()
    for i := 0; i < 50; i++ {
        turn := make(chan bool)
        go func() { turn <- true }()
        <-turn
    }
    expect("Claim waits while another operator holds the lock", len(done), 0)
    held.mu.Unlock()
    <-done
}
```

## Solution

```go
package main

import "sync"

type Kind int
const (
    Report Kind = iota
    Alarm
)

type Notice struct { Station string; Kind Kind }
type Desk struct {
    mu sync.Mutex
    claimed map[string]bool
}

func urgent(in <-chan Notice) []string {
    result := []string{}
    seen := make(map[string]bool)
    for notice := range in {
        station := notice.Station
        if notice.Kind != Alarm || station == "" || seen[station] {
            continue
        }
        seen[station] = true
        result = append(result, station)
    }
    return result
}

func (d *Desk) Claim(station string) bool {
    d.mu.Lock()
    defer d.mu.Unlock()
    if station == "" || d.claimed[station] {
        return false
    }
    if d.claimed == nil {
        d.claimed = make(map[string]bool)
    }
    d.claimed[station] = true
    return true
}
```

## Restored

The dispatch board shows the first alarm from each station. One operator takes Lake while another covers the ridge.
