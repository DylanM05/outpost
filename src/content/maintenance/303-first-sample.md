---
id: maintenance-ts-first-sample
language: typescript
kind: code
title: Recover the first sample
system: Signal desk
symbol: instrument
scene: tests
skills: ts-shapes
reviewSkill: ts-shapes
prerequisite: ts-extract-payload
---

## Briefing

A sampler assumes every batch is nonempty.

## Objective

Define `ElementOf<T>` to extract the item type of a mutable or readonly array, or never for other inputs. Implement `first<T>(items: readonly T[]): T | undefined` without modifying the array.

## Concept

An empty array has a valid element type even when there is no first element.

## Hints

1. Match a readonly array in the conditional. A mutable array also satisfies that shape.
2. Check an empty list and a list whose first item is zero. Neither case needs a fallback value.

## Starter

```typescript
type ElementOf<T> = T;
function first<T>(items: readonly T[]): T | undefined {
  return items[1];
}
```

## Checks

```javascript
expectType("Extract a readonly element","const _x: ElementOf<readonly number[]> = 2;");
expectTypeError("Allow an absent first item","const _x: string = first(['A']);",2322);
expect("Read the first reading",()=>get("first")([0,4]),0);
```

## Hidden checks

```javascript
expectType("Non-arrays yield never","declare const _v: ElementOf<string>; const _n: never = _v;");
expect("Read frozen and empty batches",()=>[get("first")(Object.freeze(["A"])),get("first")([])===undefined],["A",true]);
```

## Solution

```typescript
type ElementOf<T> = T extends readonly (infer U)[] ? U : never;
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}
```

## Restored

Empty batches no longer invent a reading.
