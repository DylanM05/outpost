---
id: maintenance-ts-retry-once
language: typescript
kind: code
title: Retry a failed weather read
system: Uplink queue
symbol: equipment
scene: tests
skills: ts-async
reviewSkill: ts-async
prerequisite: ts-batch-readings
---

## Briefing

A weather reader calls the backup even after a good response.

## Objective

Write `retry<T>(read: () => Promise<T>): Promise<T>`. Return the first success. Retry exactly once after a throw or rejection. Propagate the second failure.

## Concept

A promise may reject after the function has returned. Await the first call within the try block.

## Hints

1. Return the second promise from the catch block.
2. If both attempts throw, the caller should receive the second error. Avoid a loop that could keep retrying.

## Starter

```typescript
async function retry<T>(read: () => Promise<T>): Promise<T> {
  await read();
  return read();
}
```

## Checks

```javascript
expectType("Infer the result","const _p: Promise<number> = retry(async()=>1);");
expect("Stop after success",async()=>{let n=0;return [await get("retry")(async()=>++n),n];},[1,1]);
expect("Recover after rejection",async()=>{let n=0;return get("retry")(async()=>{if(++n===1)throw "lost";return 0;});},0);
```

## Hidden checks

```javascript
expect("Propagate the second error",async()=>{let n=0;try{await get("retry")(()=>{throw ++n;});}catch(e){return [n,e];}},[2,2]);
expectTypeError("Keep the result type","const _n: Promise<string> = retry(async()=>1);",2322);
```

## Solution

```typescript
async function retry<T>(read: () => Promise<T>): Promise<T> {
  try { return await read(); }
  catch { return read(); }
}
```

## Restored

The backup channel now stays quiet on clear days.
