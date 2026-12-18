---
id: go-shift-state
kind: code
language: go
title: Advance the radio state
system: Traffic flags
symbol: controller
scene: tests
skills: go-states
---

## Briefing

An accidental second start command resets a busy transmitter. A command should change state only when it belongs there.

## Objective

Keep `type Phase int` and the constants `Idle = 0`, `Sending = 1` and `Cooling = 2`. Implement `func advance(p Phase, event string) Phase`. Only three transitions are valid. Idle plus `"start"` begins Sending. Sending plus `"sent"` enters Cooling. Cooling plus `"reset"` returns to Idle. Ignore any other event or unknown phase.

## Concept

A named type lets a signature distinguish a phase from an arbitrary integer. A Go switch without an expression checks Boolean cases in order. The first match runs and then exits the switch unless it explicitly falls through. A final return can preserve the input for all unmatched combinations.

## Hints

1. List each valid pair of phase and command.
2. Guard each event with the state it requires.

## Starter: guided

```diff
-    case p == Cooling && event == "reset":
+    // Should a reset interrupt a live transmission?
+    case event == "reset":
```

## Starter: standard

```go
package main

type Phase int

const (
    Idle Phase = iota
    Sending
    Cooling
)

func advance(p Phase, event string) Phase {
    return p
}
```

## Starter: challenge

```go
package main

type Phase int
const (
    Idle Phase = iota
    Sending
    Cooling
)
```

## Checks

```go
expect("Start from idle", advance(Idle, "start"), Sending)
expect("Reset cannot interrupt sending", advance(Sending, "reset"), Sending)
expect("Release a cooled transmitter", advance(Cooling, "reset"), Idle)
```

## Hidden checks

```go
expect("Wait for cooldown", advance(Sending, "sent"), Cooling)
expect("Unexpected start", advance(Cooling, "start"), Cooling)
expect("Unknown event", advance(Idle, "error"), Idle)
expect("Unknown phase", advance(Phase(8), "reset"), Phase(8))
```

## Solution

```go
package main

type Phase int

const (
    Idle Phase = iota
    Sending
    Cooling
)

func advance(p Phase, event string) Phase {
    switch {
    case p == Idle && event == "start":
        return Sending
    case p == Sending && event == "sent":
        return Cooling
    case p == Cooling && event == "reset":
        return Idle
    }
    return p
}
```

## Restored

Reset now waits for the transmitter to finish cooling.
