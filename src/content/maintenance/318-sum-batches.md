---
id: maintenance-ts-sum-batches
language: typescript
kind: code
title: Reconcile two shifts
system: Reconciliation desk
symbol: controller
scene: tests
skills: ts-replay
reviewSkill: ts-replay
prerequisite: ts-replay-load
---

## Briefing

A retry arrived after a shift change.

## Objective

Implement `sumBatches(batches: readonly (readonly [string,number][])[]): number`. Sum the first amount for each ID across all batches in order.

## Concept

The lifetime of a set decides how far back duplicate detection reaches.

## Hints

1. Move the set outside the batch loop.
2. A new `Set` inside the loop forgets the IDs from earlier batches. Create it once, before the loop.

## Starter

```typescript
function sumBatches(batches: readonly (readonly [string,number][])[]): number {
  let total = 0;
  for (const batch of batches) {
    const seen = new Set<string>();
    for (const [id,n] of batch) {
      if (seen.has(id)) continue;
      seen.add(id);
      total += n;
    }
  }
  return total;
}
```

## Checks

```javascript
expectType("Accept a valid input", "const _n: number = sumBatches([[['a',2]]]);");
expectTypeError("Reject a mismatched input", "sumBatches([[[1,2]]]);");
expect("Catch cross-shift retries",()=>get("sumBatches")([[["a",2]],[],[["a",9],["b",2]]]),4);
```

## Hidden checks

```javascript
expect("Remember a zero amount",()=>get("sumBatches")([[["x",0],["x",9],["y",-2]]]),-2);
```

## Solution

```typescript
function sumBatches(batches: readonly (readonly [string,number][])[]): number {
  let total = 0;
  const seen = new Set<string>();
  for (const batch of batches) {
    for (const [id,n] of batch) {
      if (seen.has(id)) continue;
      seen.add(id);
      total += n;
    }
  }
  return total;
}
```

## Restored

The late retry leaves the total unchanged.
