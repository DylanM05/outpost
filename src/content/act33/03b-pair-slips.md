---
id: ts-pair-slips
language: typescript
kind: code
title: Keep each slip with its payload
system: Packing bench
symbol: equipment
scene: tests
skills: ts-events
---

## Briefing

A note containing the text 12 was mistaken for twelve crates.

## Objective

Define `Slip<M>` as a union of mutable tuples `[K, M[K]]`, one per key of M. Implement `describeSlip(s: Slip<{ add: number; note: string }>): string` returning the tag, a space and the value.

## Concept

Build a mapped object with one tuple per key. Index it by `keyof M` to collect its values into a union. Independent unions in the two positions allow mismatched pairs.

## Hints

1. Test a note with a number.
2. Use [K in keyof M] for the mapping and [keyof M] after the closing brace.

## Starter: guided

```typescript
type Slip<M> = [keyof M, M[keyof M]];
function describeSlip(s: Slip<{ add: number; note: string }>): string {
  return s.join(" ");
}
```

## Starter: standard

```typescript
type Slip<M> = [keyof M, unknown];
function describeSlip(s: Slip<{add:number;note:string}>): string {
  return "";
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Accept a new kind of slip","const _x: Slip<{ok:boolean}> = ['ok',true];");
expectTypeError("Keep notes textual","const _x: Slip<{add:number;note:string}> = ['note',12];");
expect("Print zero and notes",()=>[["add",0],["note","ok"]].map(get("describeSlip")),["add 0","note ok"]);
```

## Hidden checks

```javascript
expectTypeError("Reject unknown tags","const _x: Slip<{a:number}> = ['b',1];");
expectType("Support structured values","const _x: Slip<{a:{n:number};b:string}> = ['a',{n:1}];");
```

## Solution

```typescript
type Slip<M> = { [K in keyof M]: [K, M[K]] }[keyof M];
function describeSlip(s: Slip<{ add: number; note: string }>): string {
  return s.join(" ");
}
```

## Restored

The packing bench flags a mismatched slip before it reaches the scales.
