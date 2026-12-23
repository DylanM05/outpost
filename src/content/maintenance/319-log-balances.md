---
id: maintenance-ts-log-balances
language: typescript
kind: code
title: Recover the running balance
system: Reconciliation desk
symbol: controller
scene: tests
skills: ts-replay
reviewSkill: ts-replay
prerequisite: ts-replay-load
---

## Briefing

A report drops every balance except the final one.

## Objective

Implement `balances(start:number, deltas:readonly number[]): number[]`. Return a new array containing the running balance after each delta. Exclude the starting value.

## Concept

Each step uses the result of the previous step.

## Hints

1. Append exactly once per input, including zero.
2. `history[0] = total` writes to the same slot every time. `push` adds a new entry.

## Starter

```typescript
function balances(start:number, deltas:readonly number[]): number[] {
  const history: number[] = [];
  let total = start;
  for (const delta of deltas) {
    total += delta;
    history[0] = total;
  }
  return history;
}
```

## Checks

```javascript
expectType("Accept a valid input", "const _v: number[] = balances(0,[1] as const);");
expectTypeError("Reject a mismatched input", "balances(0,['1']);");
expect("Show each step",()=>get("balances")(4,[2,-1,0]),[6,5,5]);
```

## Hidden checks

```javascript
expect("Handle a quiet shift",()=>get("balances")(5,[]),[]);
```

## Solution

```typescript
function balances(start:number, deltas:readonly number[]): number[] {
  const history: number[] = [];
  let total = start;
  for (const delta of deltas) {
    total += delta;
    history.push(total);
  }
  return history;
}
```

## Restored

The clerk can inspect every intermediate balance.
