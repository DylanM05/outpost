---
id: ts-route-dispatch
language: typescript
kind: code
title: Route starts, replies and cancellations
system: Dispatch rail
symbol: controller
scene: tests
skills: ts-transitions
---

## Briefing

An operator can cancel a request even after the next read starts. The cancel button needs the same ticket check as a reply.

## Objective

Keep `Board<T>` from the ticket gate. Define `DispatchEvent<T>` with kind `"start"`, `"cancel"` or `"reply"`. Every event has a numeric ticket. Only a reply carries `value: T`. Write `route<T>(board: Board<T>, event: DispatchEvent<T>): Board<T>`. Start always produces a fresh waiting board. A matching cancel returns idle. A matching reply returns ready with its value. Ignore all other events by returning the same object. Never mutate inputs.

## Concept

A reducer computes a new state from the current state and one event. First handle the event that always applies. Then one guard can protect all actions that require a matching active operation.

## Hints

1. Start can replace an existing wait.
2. Narrow the event by kind before reading its value.

## Starter: guided

```typescript
type Board<T> = { status: "idle" } | { status: "waiting"; ticket: number } | { status: "ready"; value: T };
type DispatchEvent<T> =
  | { kind: "start"; ticket: number }
  | { kind: "cancel"; ticket: number }
  | { kind: "reply"; ticket: number; value: T };
function route<T>(board: Board<T>, event: DispatchEvent<T>): Board<T> {
  if (event.kind === "start") return { status: "waiting", ticket: event.ticket };
  if (board.status !== "waiting") return board;
  if (event.kind === "cancel") return { status: "idle" };
  return { status: "ready", value: event.value };
}
```

## Starter: standard

```typescript
type Board<T> = { status: "idle" } | { status: "waiting"; ticket: number } | { status: "ready"; value: T };
type DispatchEvent<T> =
  | { kind: "start"; ticket: number }
  | { kind: "cancel"; ticket: number }
  | { kind: "reply"; ticket: number; value: T };
function route<T>(board: Board<T>, event: DispatchEvent<T>): Board<T> {
  return board;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Start a request", "const _b: Board<number> = route<number>({status:'idle'},{kind:'start',ticket:0});");
expectTypeError("A reply needs a payload", "const _e: DispatchEvent<string> = {kind:'reply',ticket:1};",2322);
expect("Start and deliver a read",()=>{const f=get("route");const b=f({status:"idle"},{kind:"start",ticket:1});return [b,f(b,{kind:"reply",ticket:1,value:5})];},[{status:"waiting",ticket:1},{status:"ready",value:5}]);
expect("Cancel only the active request",()=>{const f=get("route"),b={status:"waiting",ticket:1};return [f(b,{kind:"cancel",ticket:0})===b,f(b,{kind:"cancel",ticket:1})];},[true,{status:"idle"}]);
```

## Hidden checks

```javascript
expectTypeError("Cancel carries no value", "const _e: DispatchEvent<number> = {kind:'cancel',ticket:0,value:2};",2353);
expect("Replace the active ticket and ignore the previous reply",()=>{const f=get("route"),b=f(Object.freeze({status:"waiting",ticket:7}),{kind:"start",ticket:8});return [b,f(b,{kind:"reply",ticket:7,value:1})===b];},[{status:"waiting",ticket:8},true]);
```

## Solution

```typescript
type Board<T> = { status: "idle" } | { status: "waiting"; ticket: number } | { status: "ready"; value: T };
type DispatchEvent<T> =
  | { kind: "start"; ticket: number }
  | { kind: "cancel"; ticket: number }
  | { kind: "reply"; ticket: number; value: T };
function route<T>(board: Board<T>, event: DispatchEvent<T>): Board<T> {
  if (event.kind === "start") return { status: "waiting", ticket: event.ticket };
  if (board.status !== "waiting" || board.ticket !== event.ticket) return board;
  if (event.kind === "cancel") return { status: "idle" };
  return { status: "ready", value: event.value };
}
```

## Restored

Operators can safely cancel an old request while the new one is in flight.
