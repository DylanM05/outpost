---
id: ts-seal-snapshot
language: typescript
kind: code
title: Seal a meter snapshot
system: Signal desk
symbol: instrument
scene: tests
skills: ts-shapes
---

## Briefing

Operators need a stable copy of a flat record. Yesterday a report changed when its source meter ticked.

## Objective

Define `Snapshot<T>` with the same keys and value types as T, all read-only. Implement `snapshot<T extends object>(source: T): Snapshot<T>`. Return a fresh shallow copy. Preserve optional fields. You only need to handle plain records.

## Concept

The return annotation controls the writes TypeScript permits. The function body controls whether the record shares its identity with the source. For example, `const next = { ...old, count: 2 }` copies the fields and replaces one.

## Hints

1. Use a mapped type or the built-in Readonly utility.
2. Run the starter. Its type checks pass even though the copy changes.

## Starter: guided

```typescript
type Snapshot<T> = Readonly<T>;
function snapshot<T extends object>(source: T): Snapshot<T> {
  // This view still follows the live meter.
  return source;
}
```

## Starter: standard

```typescript
type Snapshot<T> = T;
function snapshot<T extends object>(source: T): Snapshot<T> {
  return source;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Keep each field’s type", "const _s: Snapshot<{n:number; note?:string}> = {n: 4}; const _n: number = _s.n;");
expectTypeError("Block writes through the returned view", "snapshot({n: 2}).n = 3;", 2540);
expect("Keep the original count after a tick", () => { const m={n:4}; const s=get("snapshot")(m); m.n++; return s.n; }, 4);
```

## Hidden checks

```javascript
expectTypeError("Reject the wrong field type", "const _s: Snapshot<{ok:boolean}> = {ok: 4};", 2322);
expect("Copy a different record without cloning nested data", () => {const a={tags:["A"],live:false}; const b=get("snapshot")(a); return [b!==a,b.tags===a.tags,b.live];}, [true,true,false]);
```

## Solution

```typescript
type Snapshot<T> = { readonly [K in keyof T]: T[K] };
function snapshot<T extends object>(source: T): Snapshot<T> {
  return { ...source };
}
```

## Restored

The printed count now matches the instant the operator took the snapshot.
