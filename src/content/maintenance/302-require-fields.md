---
id: maintenance-ts-require-fields
language: typescript
kind: code
title: Check the departure manifest
system: Signal desk
symbol: instrument
scene: tests
skills: ts-shapes
reviewSkill: ts-shapes
prerequisite: ts-extract-payload
---

## Briefing

The departure desk accepts manifests with missing signatures.

## Objective

Define `Complete<T>` to require every field while preserving each value type and any readonly modifier. Implement `hasSignature(record: { signature?: string }): boolean`. Only a nonblank signature counts.

## Concept

Required keys describe the finished record. The intake check still receives partial records.

## Hints

1. Remove the optional modifier with -? and trim whitespace before checking length.
2. Try a signature containing only spaces. Its length changes after trimming.

## Starter

```typescript
type Complete<T> = T;
function hasSignature(record: {signature?: string}): boolean {
  return record.signature !== undefined;
}
```

## Checks

```javascript
expectType("Accept a filled form","const _r: Complete<{id?:number}> = {id:0};");
expectTypeError("Require every field","const _r: Complete<{id?:number}> = {};");
expect("Reject blank signatures",()=>[{}, {signature:" "},{signature:"Jo"}].map(get("hasSignature")),[false,false,true]);
```

## Hidden checks

```javascript
expectTypeError("Keep readonly fields","declare const _r: Complete<{readonly id?:string}>; _r.id='a';",2540);
expectTypeError("Preserve the value type","const _r: Complete<{id?:number}> = {id:'x'};",2322);
```

## Solution

```typescript
type Complete<T> = { [K in keyof T]-?: T[K] };
function hasSignature(record: {signature?: string}): boolean {
  return (record.signature?.trim().length ?? 0) > 0;
}
```

## Restored

Unsigned departures stay in the queue.
