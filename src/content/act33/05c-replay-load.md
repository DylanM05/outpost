---
id: ts-replay-load
language: typescript
kind: code
title: Rebuild the shift total
system: Reconciliation desk
symbol: controller
scene: tests
skills: ts-replay
---

## Briefing

Receipts arrive in filing order. Sorting them by ID moves a stock count to the wrong side of a delivery.

## Objective

Implement `replayLoad(start: number, rows: readonly {id: string; slip: Cargo}[]): number`. Define Cargo as the tuple union ["add", number], ["count", number] or ["note", string]. Add increases the total, count replaces it and note leaves it unchanged. Apply only the first occurrence of each ID in input order. Each call starts fresh.

## Concept

Replaying the same history from the same start should always yield the same state. Counts make the sequence important because they replace everything accumulated so far.

## Hints

1. Try a count followed by an addition.
2. Keep a local set and skip a repeated ID before calling applyCargo.

## Starter: guided

```typescript
type Cargo = ["add", number] | ["count", number] | ["note", string];
function applyCargo(total: number, [tag, value]: Cargo): number {
  if (tag === "add") return total + value;
  if (tag === "count") return value;
  return total;
}
function replayLoad(start: number, rows: readonly {id: string; slip: Cargo}[]): number {
  const seen = new Set<string>();
  let total = start;
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    // Record accepted receipts here.
    total = applyCargo(total, row.slip);
  }
  return total;
}
```

## Starter: standard

```typescript
type Cargo = ["add", number] | ["count", number] | ["note", string];
function applyCargo(total: number, [tag, value]: Cargo): number {
  if (tag === "add") return total + value;
  if (tag === "count") return value;
  return total;
}
function replayLoad(start: number, rows: readonly {id:string; slip:Cargo}[]): number {
  return start;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Accept a read-only log","declare const _r: readonly {id:string;slip:Cargo}[]; const _n: number = replayLoad(0,_r);");
expectTypeError("Check every payload","replayLoad(1,[{id:'a',slip:['add','2']}]);");
expect("Ignore retries",()=>get("replayLoad")(1,[{id:"a",slip:["add",2]},{id:"a",slip:["add",8]}]),3);
expect("Replay in filing order",()=>get("replayLoad")(9,[{id:"z",slip:["count",1]},{id:"a",slip:["add",4]}]),5);
```

## Hidden checks

```javascript
expect("Ignore a retry even after another receipt", () => get("replayLoad")(1, [
  { id: "a", slip: ["add", 4] },
  { id: "b", slip: ["add", 3] },
  { id: "a", slip: ["count", 40] },
]), 8);

expect("Keep each replay independent",()=>{const f=get("replayLoad"),r=Object.freeze([{id:"x",slip:["note","5"]},{id:"x",slip:["add",5]},{id:"y",slip:["add",2]}]);return [f(2,r),f(1,r),f(4,[])];},[4,3,4]);
expectTypeError("Reject unknown tags","const _s: Cargo = ['move',1];");
```

## Solution

```typescript
type Cargo = ["add", number] | ["count", number] | ["note", string];
function applyCargo(total: number, [tag, value]: Cargo): number {
  if (tag === "add") return total + value;
  if (tag === "count") return value;
  return total;
}
function replayLoad(start: number, rows: readonly {id: string; slip: Cargo}[]): number {
  const seen = new Set<string>();
  let total = start;
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    total = applyCargo(total, row.slip);
  }
  return total;
}
```

## Restored

The rebuilt shift matches the signed paper copy.
