---
id: ts-ticket-gate
language: typescript
kind: code
title: Guard the ticket gate
system: Dispatch rail
symbol: controller
scene: tests
skills: ts-transitions
---

## Briefing

The dispatch board accepted an old reading because its lamp was still showing “waiting”.

## Objective

Define `Board<T>` with three variants. Idle has only `status: "idle"`. Waiting has `status: "waiting"` and numeric `ticket`. Ready has `status: "ready"` and `value: T`. Implement `deliver<T>(board: Board<T>, ticket: number, value: T): Board<T>`. Only a matching waiting ticket can produce a fresh ready board. Never mutate the input board. Return the original object unchanged otherwise.

## Concept

Use separate variants for fields that belong together. A single interface with optional ticket and value would also allow a waiting state with no ticket.

## Hints

1. Check the status before accessing ticket.
2. Use a strict equality check. Ticket zero is valid.

## Starter: guided

```typescript
type Board<T> = { status: "idle" } | { status: "waiting"; ticket: number } | { status: "ready"; value: T };
function deliver<T>(board: Board<T>, ticket: number, value: T): Board<T> {
  if (board.status !== "waiting") return board;
  return { status: "ready", value };
}
```

## Starter: standard

```typescript
type Board<T> = { status: "idle" } | { status: "waiting"; ticket: number } | { status: "ready"; value: T };
function deliver<T>(board: Board<T>, ticket: number, value: T): Board<T> {
  return board;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("A ready board carries the original type", "const _b: Board<string> = deliver({status:'waiting',ticket:1},1,'ok');");
expectTypeError("Waiting requires a ticket", "const _b: Board<number> = {status:'waiting'};",2322);
expect("Deliver ticket zero",()=>get("deliver")({status:"waiting",ticket:0},0,false),{status:"ready",value:false});
expect("Ignore a late reply",()=>{const b={status:"waiting",ticket:3};return get("deliver")(b,2,9)===b;},true);
```

## Hidden checks

```javascript
expect("Preserve the original waiting board for a matching ticket", () => {
  const board = Object.freeze({ status: "waiting", ticket: 7 });
  const ready = get("deliver")(board, 7, "done");
  return [ready !== board, ready, board.ticket];
}, [true, { status: "ready", value: "done" }, 7]);

expectTypeError("A ready board requires the right value type", "const _b: Board<number> = {status:'ready',value:'zero'};",2322);
expect("Leave idle and ready boards alone",()=>[{status:"idle"},{status:"ready",value:7}].every(b=>get("deliver")(Object.freeze(b),0,2)===b),true);
```

## Solution

```typescript
type Board<T> = { status: "idle" } | { status: "waiting"; ticket: number } | { status: "ready"; value: T };
function deliver<T>(board: Board<T>, ticket: number, value: T): Board<T> {
  if (board.status !== "waiting" || board.ticket !== ticket) return board;
  return { status: "ready", value };
}
```

## Restored

The board now rejects delayed readings even during another poll.
