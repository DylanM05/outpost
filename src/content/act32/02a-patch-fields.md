---
id: ts-patch-fields
language: typescript
kind: code
title: Repair one field at a time
system: Schema press
symbol: equipment
scene: tests
skills: ts-shapes
---

## Briefing

A calibration form sends only the fields the operator touched. Replacing the whole settings record erases the rest.

## Objective

Define `Patch<T>` so every key is optional and keeps its original value type. Implement `applyPatch<T extends object>(base: T, patch: Patch<T>): T`. Return a new plain record with supplied keys overriding the base, including zero and false. Do a shallow merge.

## Concept

The question mark in `[Key in keyof T]?: T[Key]` makes each field optional. When objects spread into the same literal, the last occurrence of a key wins. A missing key differs from a supplied false value.

## Hints

1. Try the starter with a patch that changes an existing field.
2. Place the higher priority record last.

## Starter: guided

```typescript
type Patch<T> = Partial<T>;
function applyPatch<T extends object>(base: T, patch: Patch<T>): T {
  return { ...patch, ...base };
}
```

## Starter: standard

```typescript
type Patch<T> = T;
function applyPatch<T extends object>(base: T, patch: Patch<T>): T {
  return base;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Allow a single field", "const _p: Patch<{a:string;b:number}> = {b:0};");
expectTypeError("Keep the original value type", "const _p: Patch<{kw:number}> = {kw:'5'};",2322);
expect("Replace one value, preserve the other",()=>get("applyPatch")({name:"A",kw:7},{kw:0}),{name:"A",kw:0});
```

## Hidden checks

```javascript
expectTypeError("Reject an unknown key", "const _p: Patch<{a:string}> = {extra:true};",2353);
expect("Keep the input intact",()=>{const a={on:true};const b=get("applyPatch")(a,{on:false});return [a.on,b.on,get("applyPatch")(a,{})!==a];},[true,false,true]);
```

## Solution

```typescript
type Patch<T> = { [K in keyof T]?: T[K] };
function applyPatch<T extends object>(base: T, patch: Patch<T>): T {
  return { ...base, ...patch };
}
```

## Restored

The operator lowers the alarm threshold to zero without losing the station name.
