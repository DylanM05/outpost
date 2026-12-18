---
id: ts-batch-readings
language: typescript
kind: code
title: Poll a row of meters
system: Reply buffer
symbol: instrument
scene: tests
skills: ts-async
---

## Briefing

Polling one meter at a time takes longer than the dispatch window. A slow east relay sometimes answers after the west relay.

## Objective

Implement `batch<T>(reads: readonly (() => Promise<T>)[]): Promise<Reply<T>[]>` using the Reply shape from the last repair. Start every read once before waiting for any to finish. Keep input order. Use an Error’s message or `"offline"` for other failures. Handle an empty list.

## Concept

Calling map with an async callback starts one operation per entry. Promise.all returns results in input order. Catch each failure inside its own operation so a rejection cannot discard the other replies.

## Hints

1. Try mapping each reader to a call to capture. Include your helper in this file.
2. Return Promise.all over the resulting promises.

## Starter: guided

```typescript
type Reply<T> = { ok: true; value: T } | { ok: false; reason: string };
async function batch<T>(reads: readonly (() => Promise<T>)[]): Promise<Reply<T>[]> {
  const replies: Reply<T>[] = [];
  for (const read of reads) {
    try {
      replies.push({ ok: true, value: await read() });
    } catch (error) {
      replies.push({ ok: false, reason: error instanceof Error ? error.message : "offline" });
    }
  }
  return replies;
}
```

## Starter: standard

```typescript
type Reply<T> = { ok: true; value: T } | { ok: false; reason: string };
async function batch<T>(reads: readonly (() => Promise<T>)[]): Promise<Reply<T>[]> {
  return [];
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Accept a readonly list", "declare const _reads: readonly (()=>Promise<string>)[]; const _r: Promise<Reply<string>[]> = batch(_reads);");
expect("Keep a good reading beside a failed one",()=>get("batch")([async()=>3,async()=>{throw new Error("ice");}]),[{ok:true,value:3},{ok:false,reason:"ice"}]);
expect("Start both reads before either finishes",async()=>{const log=[];const read=async n=>{log.push(n);await Promise.resolve();log.push(-n);return n;};await get("batch")([()=>read(1),()=>read(2)]);return log;},[1,2,-1,-2]);
```

## Hidden checks

```javascript
expect("Handle no meters",()=>get("batch")([]),[]);
expect("Keep input order and contain synchronous errors",()=>get("batch")([async()=>{await Promise.resolve();return 0;},()=>{throw null;},async()=>2]),[{ok:true,value:0},{ok:false,reason:"offline"},{ok:true,value:2}]);
expectTypeError("Do not erase the payload type", "const _r: Promise<Reply<number>[]> = batch([async()=>'A']);",2322);
```

## Solution

```typescript
type Reply<T> = { ok: true; value: T } | { ok: false; reason: string };
async function batch<T>(reads: readonly (() => Promise<T>)[]): Promise<Reply<T>[]> {
  return Promise.all(reads.map(async (read): Promise<Reply<T>> => {
    try {
      return { ok: true, value: await read() };
    } catch (error) {
      return { ok: false, reason: error instanceof Error ? error.message : "offline" };
    }
  }));
}
```

## Restored

The board fills one row per meter even when a neighbor loses contact.
