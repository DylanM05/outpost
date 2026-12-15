---
id: maintenance-ts-fallback-reading
language: typescript
kind: code
title: Select a backup reading
system: Uplink queue
symbol: equipment
scene: tests
skills: ts-async
reviewSkill: ts-async
prerequisite: ts-batch-readings
---

## Briefing

A station reports zero wind. A truthiness check replaces it with yesterday’s reading.

## Objective

Write `readOr<T>(read: () => Promise<T>, fallback: T): Promise<T>`. Use the fallback only if the call throws or rejects. Keep every successful value.

## Concept

A fulfilled promise can contain false, zero or an empty string. None of those signals a rejected promise.

## Hints

1. Separate error handling from value handling with try and catch.
2. Test a successful read of zero with a fallback of seven. The returned value should be zero.

## Starter

```typescript
async function readOr<T>(read:()=>Promise<T>, fallback:T):Promise<T> {
  return (await read()) || fallback;
}
```

## Checks

```javascript
expectType("Return a typed promise","const _x: Promise<number> = readOr(async()=>2,4);");
expect("Preserve calm conditions",()=>get("readOr")(async()=>0,7),0);
expect("Recover after rejection",()=>get("readOr")(async()=>{throw "down";},7),7);
```

## Hidden checks

```javascript
expectTypeError("Reject an incompatible explicit fallback","readOr<number>(async()=>2,'3');",2345);
expect("Handle synchronous failure",()=>get("readOr")(()=>{throw 1;},false),false);
```

## Solution

```typescript
async function readOr<T>(read:()=>Promise<T>, fallback:T):Promise<T> {
  try { return await read(); }
  catch { return fallback; }
}
```

## Restored

The windsock log records calm conditions accurately.
