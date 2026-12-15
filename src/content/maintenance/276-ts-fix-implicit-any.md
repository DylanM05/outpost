---
id: maintenance-ts-fix-implicit-any
language: typescript
title: Fix implicit any parameters and nullable property access under strict TypeScript
system: Type bench
symbol: instrument
scene: tests
skills: ts-fundamentals
reviewSkill: ts-fundamentals
prerequisite: ts-strict-interfaces-readonly
---

## Briefing

Strict mode flags the untyped `specs` parameter with `TS7006`. Once you give it the sensor array type, TypeScript can see that a reading may omit `watts` and reports `TS18048` on the addition.

## Objective

Make `totalWatts(specs)` accept a readonly array of `SensorSpec` and return the total as a number. Count a missing `watts` value as zero.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. The helper only reads the array, so accept a readonly array of sensors. Then consider what addition does when watts is absent.

## Starter

```typescript
interface SensorSpec {
  id: string;
  watts?: number;
}

function totalWatts(specs) {
  let sum = 0;
  for (const s of specs) {
    sum += s.watts;
  }
  return sum;
}
```

## Checks

```javascript
expectType("totalWatts accepts readonly SensorSpec[] and returns number", "const _s: readonly SensorSpec[] = [{ id: 'A' }, { id: 'B', watts: 25 }]; const _n: number = totalWatts(_s);");
expect("sums watts while defaulting missing watts to 0", () =>
  get("totalWatts")([{ id: "A", watts: 10 }, { id: "B" }, { id: "C", watts: 35 }]),
  45,
);
```

## Hidden checks

```javascript
expectTypeError("rejects wrong item type", "totalWatts([123]);", 2322);
expect("returns 0 for empty list", () => get("totalWatts")([]), 0);
```

## Solution

```typescript
interface SensorSpec {
  id: string;
  watts?: number;
}

function totalWatts(specs: readonly SensorSpec[]): number {
  let sum = 0;
  for (const s of specs) {
    sum += s.watts ?? 0;
  }
  return sum;
}
```

## Restored

Type bench legacy helper repaired — strict parameter annotations and nullish defaults are clean.
