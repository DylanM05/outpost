---
id: coast-resolve
kind: code
language: go
title: Read resolver answers
system: Coastal names
symbol: controller
scene: tests
skills: go-urls
---

## Briefing

A single service can have more than one network address. The diagnostics panel needs to distinguish a failed lookup from a successful list.

## Objective

Implement `addresses(name string, lookup func(string) ([]string, error)) []string`. Call lookup exactly once on name. Return all addresses in the supplied order on success. Return nil if lookup reports an error, even if it also supplied partial results.

## Concept

An A record can hold an IPv4 address and an AAAA record an IPv6 address. A resolver may return multiple results. The standard library’s net.LookupHost matches this function signature. In the lab a supplied function provides deterministic answers without network access. Production HTTP clients handle resolution themselves.

## Hints

1. Capture both return values.
2. Several addresses can belong to a single name.

## Starter: guided

```diff
-    return answers
+    // How many records did the resolver return?
+    return answers[:1]
```

## Starter: standard

```go
package main

func addresses(name string, lookup func(string) ([]string, error)) []string {
    return nil
}
```

## Starter: challenge

```go
package main
```

## Checks

```go
one := func(s string) ([]string,error) { return []string{"192.0.2.1"},nil }
many := func(s string) ([]string,error) {return []string{"2001:db8::1","192.0.2.3"},nil}
expect("Single address",addresses("pier.example",one),[]string{"192.0.2.1"})
expect("Both families",addresses("pier.example",many),[]string{"2001:db8::1","192.0.2.3"})
```

## Hidden checks

```go
calls := 0
seen := ""
bad := func(s string) ([]string,error) {
    calls++
    seen = s
    return []string{"192.0.2.7"},opFmt.Errorf("lookup failed")
}
expect("Ignore partial answers",addresses("mist.example",bad) == nil,true)
expect("One name lookup",calls == 1 && seen == "mist.example",true)
empty := func(s string) ([]string,error) {return []string{},nil}
expect("No records",len(addresses("quiet.example",empty)),0)
```

## Solution

```go
package main

func addresses(name string, lookup func(string) ([]string, error)) []string {
    answers, err := lookup(name)
    if err != nil {
        return nil
    }
    return answers
}
```

## Restored

The operator can see every address supplied by the resolver.
