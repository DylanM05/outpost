---
id: maintenance-ts-last-reading
language: typescript
kind: code
title: Keep the latest reading
system: Reconciliation desk
symbol: controller
scene: tests
skills: ts-replay
reviewSkill: ts-replay
prerequisite: ts-replay-load
---

## Briefing

The archive needs the last value for each probe in first-seen probe order.

## Objective

Implement `latest(rows: readonly [string,number][]): number[]`. A repeated probe replaces its value while keeping its place.

## Concept

Map updates preserve insertion order.

## Hints

1. Try replacing an earlier value with zero.
2. `Map.set` on an existing key replaces its value and keeps its position, so the `has` check is not needed.

## Starter

```typescript
function latest(rows: readonly [string,number][]): number[] {
  const values = new Map<string,number>();
  for (const [id,n] of rows) if (!values.has(id)) values.set(id,n);
  return Array.from(values.values());
}
```

## Checks

```javascript
expectType("Accept a valid input", "declare const _r: readonly [string,number][]; const _x: number[] = latest(_r);");
expectTypeError("Reject a mismatched input", "latest([['x','1']]);");
expect("Replace in place",()=>get("latest")([["z",2],["a",4],["z",0]]),[0,4]);
```

## Hidden checks

```javascript
expect("Keep equal readings",()=>get("latest")([["b",1],["a",1]]),[1,1]);
```

## Solution

```typescript
function latest(rows: readonly [string,number][]): number[] {
  const values = new Map<string,number>();
  for (const [id,n] of rows) values.set(id,n);
  return Array.from(values.values());
}
```

## Restored

The archive reflects the most recent measurements.
