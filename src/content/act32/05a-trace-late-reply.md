---
id: ts-trace-late-reply
language: typescript
kind: predict
title: Trace a late reply
system: Dispatch rail
symbol: controller
scene: console
skills: ts-transitions, reading-code
---

## Briefing

Message 8 is already in flight when message 7 arrives. The dispatcher checks the ticket before changing the board.

## Objective

Predict the three printed lines. Watch for a return that leaves the current object in place.

## Concept

A discriminant such as status tells the compiler which fields exist. A ticket identifies the particular operation. Two requests can have the same status but different tickets.

## Hints

1. A reply needs both the waiting status and a matching ticket.
2. After a successful delivery, later deliveries see the ready state.

## Program

```typescript
type Board = { status: "waiting"; ticket: number } | { status: "ready"; kw: number };
function deliver(board: Board, ticket: number, kw: number): Board {
  if (board.status !== "waiting" || board.ticket !== ticket) return board;
  return { status: "ready", kw };
}
const a = deliver({ status: "waiting", ticket: 8 }, 7, 40);
console.log(a.status);
const b = deliver(a, 8, 0);
console.log(b.status === "ready" ? b.kw : -1);
console.log(deliver(b, 8, 5) === b);
```

## Output

```text
waiting
0
true
```

## Restored

The log shows exactly when the dispatcher discarded a delayed message.
