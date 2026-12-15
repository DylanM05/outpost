---
id: maintenance-ts-pair-fields
language: typescript
kind: code
title: Label a reading
system: Signal desk
symbol: instrument
scene: tests
skills: ts-shapes
reviewSkill: ts-shapes
prerequisite: ts-extract-payload
---

## Briefing

The display emits loose key and value pairs. A temperature can get a station name by mistake.

## Objective

Define `Entry<T>` as a union of matching `[key, value]` tuples for records with required fields. Implement `pair<T, K extends keyof T>(record: T, key: K): [K, T[K]]`.

## Concept

Mapping over keys builds one tuple per property. Indexing that mapped type with keyof T combines the tuples into a union.

## Hints

1. Use the current mapped key in both positions of the tuple.
2. For a record with id and kw, compare the pairs ["id", "A"] and ["id", 3]. Only the first should compile.

## Starter

```typescript
type Entry<T> = [keyof T, T[keyof T]];
function pair<T, K extends keyof T>(record: T, key: K): [K,T[K]] {
  return [key, record[key]];
}
```

## Checks

```javascript
expectType("Accept the correct pairing","const _e: Entry<{id:string;kw:number}> = ['kw',0];");
expectTypeError("Reject swapped types","const _e: Entry<{id:string;kw:number}> = ['kw','zero'];");
expect("Preserve false",()=>get("pair")({ok:false},"ok"),["ok",false]);
```

## Hidden checks

```javascript
expectTypeError("Reject an unknown key","pair({x:1},'y');",2345);
expectType("Preserve literal key","const _p: ['x',number] = pair({x:1,y:'a'},'x');");
```

## Solution

```typescript
type Entry<T> = { [K in keyof T]: [K,T[K]] }[keyof T];
function pair<T, K extends keyof T>(record: T, key: K): [K,T[K]] {
  return [key, record[key]];
}
```

## Restored

Every label now travels with a compatible value.
