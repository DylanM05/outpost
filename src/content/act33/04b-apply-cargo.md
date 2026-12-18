---
id: ts-apply-cargo
language: typescript
kind: code
title: Reconcile the weigh station
system: Weigh station
symbol: instrument
scene: tests
skills: ts-events
---

## Briefing

A stock count of zero left yesterday’s crates on the board.

## Objective

Define `Cargo` as the union of mutable tuples for add (number), count (number) and note (string). Implement `applyCargo(total: number, slip: Cargo): number`. Add deliveries, replace the total on count and ignore notes.

## Concept

A reducer computes the next state from the previous state and one event. Checking the tag tells you what the value means, even when the value is zero.

## Hints

1. Check the tag first.
2. A count always replaces the previous total.

## Starter: guided

```typescript
type Cargo = ["add", number] | ["count", number] | ["note", string];
function applyCargo(total: number, [tag, value]: Cargo): number {
  if (tag === "add") return total + value;
  if (tag === "count") return value || total;
  return total;
}
```

## Starter: standard

```typescript
type Cargo = ["add", number] | ["count", number] | ["note", string];
function applyCargo(total: number, slip: Cargo): number {
  return total;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Support all three actions","const _s: Cargo[] = [['add',2],['count',0],['note','dry']]; const _n: number = applyCargo(2,_s[0]);");
expectTypeError("Reject a text count","applyCargo(2,['count','0']);");
expect("Clear an empty platform",()=>get("applyCargo")(9,["count",0]),0);
expect("Add to the previous load",()=>get("applyCargo")(3,["add",5]),8);
```

## Hidden checks

```javascript
expect("Handle notes and counts",()=>[["note","23"],["count",2]].map(s=>get("applyCargo")(8,s)),[8,2]);
expectTypeError("Reject other actions","const _s: Cargo = ['set',3];");
```

## Solution

```typescript
type Cargo = ["add", number] | ["count", number] | ["note", string];
function applyCargo(total: number, [tag, value]: Cargo): number {
  if (tag === "add") return total + value;
  if (tag === "count") return value;
  return total;
}
```

## Restored

The empty platform finally reads zero.
