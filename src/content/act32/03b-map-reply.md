---
id: ts-map-reply
language: typescript
kind: code
title: Convert a reply after it arrives
system: Uplink queue
symbol: equipment
scene: tests
skills: ts-async
---

## Briefing

The relay returns a promise for a reading. A display formatter expects the reading itself.

## Objective

Write `mapReply<A, B>(read: () => Promise<A>, convert: (value: A) => B): Promise<B>`. Call read once. After it resolves, pass its value to the synchronous converter once. Propagate failures without calling convert on a failed read.

## Concept

Two type parameters let the output differ from the input. In an async function, `const value = await read()` has the resolved type. Returning a value wraps it in a promise. An uncaught error rejects that promise.

## Hints

1. Inspect how many times the starter contacts the relay.
2. Reuse the first resolved value when calling convert.

## Starter: guided

```typescript
async function mapReply<A, B>(read: () => Promise<A>, convert: (value: A) => B): Promise<B> {
  const first = await read();
  return convert(await read());
}
```

## Starter: standard

```typescript
async function mapReply<A, B>(read: () => Promise<A>, convert: (value: A) => B): Promise<B> {
  throw new Error("Connect the formatter");
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Infer the converted result", "const _p: Promise<string> = mapReply(async()=>3, n=>n.toFixed(1));");
await expect("Read and convert exactly once", async () => {
  let reads = 0;
  let conversions = 0;
  const value = await get("mapReply")(async () => ++reads, x => {
    conversions++;
    return "R" + x;
  });
  return [value, reads, conversions];
}, ["R1", 1, 1]);
```

## Hidden checks

```javascript
await expect("Propagate converter failures", async () => {
  const failure = new Error("conversion failed");
  try {
    await get("mapReply")(async () => 1, () => { throw failure; });
  } catch (error) {
    return error === failure;
  }
  return false;
}, true);

expectTypeError("Prevent result widening", "const _p: Promise<number> = mapReply(async()=>1,n=>String(n));",2322);
expect("Skip conversion on rejection",async()=>{let n=0;try{await get("mapReply")(async()=>{throw "lost";},()=>++n);}catch(e){return [e,n];}},["lost",0]);
```

## Solution

```typescript
async function mapReply<A, B>(read: () => Promise<A>, convert: (value: A) => B): Promise<B> {
  return convert(await read());
}
```

## Restored

Each display update consumes one radio request.
