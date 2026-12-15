---
id: ts-capture-failure
language: typescript
kind: code
title: Turn a rejected read into data
system: Reply buffer
symbol: instrument
scene: tests
skills: ts-async
---

## Briefing

A lost radio link should leave a reason beside the failed meter. The other meters still need to report.

## Objective

Define `Reply<T>` as either `{ ok: true; value: T }` or `{ ok: false; reason: string }`. Implement `capture<T>(read: () => Promise<T>): Promise<Reply<T>>`. Call read once. Wrap a successful value. For a thrown or rejected Error use its message. For any other failure use `"offline"`.

## Concept

Inside a try block, await the operation so a rejection reaches the catch block. In strict TypeScript a caught value is unknown. The test `error instanceof Error` lets you read its message safely.

## Hints

1. Place the call itself inside the try block to catch synchronous failures.
2. Avoid converting arbitrary thrown values into strings.

## Starter: guided

```typescript
type Reply<T> = { ok: true; value: T } | { ok: false; reason: string };
async function capture<T>(read: () => Promise<T>): Promise<Reply<T>> {
  try {
    return { ok: true, value: await read() };
  } catch (error) {
    return { ok: false, reason: "offline" };
  }
}
```

## Starter: standard

```typescript
type Reply<T> = { ok: true; value: T } | { ok: false; reason: string };
async function capture<T>(read: () => Promise<T>): Promise<Reply<T>> {
  return { ok: true, value: await read() };
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("A successful reply carries its original type", "const _r: Promise<Reply<number>> = capture(async()=>4);");
expectTypeError("An error needs a reason", "const _r: Reply<number> = {ok:false};",2322);
expect("Keep a zero reading",()=>get("capture")(async()=>0),{ok:true,value:0});
expect("Preserve an Error message",()=>get("capture")(async()=>{throw new Error("ice");}),{ok:false,reason:"ice"});
```

## Hidden checks

```javascript
expect("Fall back on a thrown string",()=>get("capture")(()=>{throw "broken";}),{ok:false,reason:"offline"});
expectTypeError("Narrow before accessing a value", "declare const _r: Reply<string>; _r.value;",2339);
```

## Solution

```typescript
type Reply<T> = { ok: true; value: T } | { ok: false; reason: string };
async function capture<T>(read: () => Promise<T>): Promise<Reply<T>> {
  try {
    return { ok: true, value: await read() };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : "offline" };
  }
}
```

## Restored

An offline meter now leaves a clear reason on the board.
