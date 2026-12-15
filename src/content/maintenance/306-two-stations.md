---
id: maintenance-ts-two-stations
language: typescript
kind: code
title: Join two station feeds
system: Uplink queue
symbol: equipment
scene: tests
skills: ts-async
reviewSkill: ts-async
prerequisite: ts-batch-readings
---

## Briefing

The airfield needs a count and a label. A slow count should never delay the start of the label request.

## Objective

Write `joinFeeds<A, B>(left: () => Promise<A>, right: () => Promise<B>): Promise<[A, B]>`. Start left then right without waiting between calls. Keep the results in that order and propagate rejections.

## Concept

Promise.all on a pair preserves position even when the two results have different types.

## Hints

1. Call both functions inside the array literal passed to Promise.all.
2. An await inside the array literal pauses evaluation before the second function can start.

## Starter

```typescript
async function joinFeeds<A,B>(left:()=>Promise<A>, right:()=>Promise<B>): Promise<[A,B]> {
  return [await left(), await right()];
}
```

## Checks

```javascript
expectType("Keep tuple positions","const _p: Promise<[number,string]> = joinFeeds(async()=>1,async()=>'A');");
expect("Start both feeds immediately",async()=>{const log=[];const pair=await get("joinFeeds")(async()=>{log.push(1);await Promise.resolve();log.push(3);return 0;},async()=>{log.push(2);return "A";});return [log,pair];},[[1,2,3],[0,"A"]]);
```

## Hidden checks

```javascript
expectTypeError("Reject reversed positions","const _p: Promise<[string,number]> = joinFeeds(async()=>1,async()=>'A');",2322);
expect("Propagate a rejected feed",async()=>{try{await get("joinFeeds")(async()=>false,async()=>{throw "radio";});}catch(e){return e;}}, "radio");
```

## Solution

```typescript
async function joinFeeds<A,B>(left:()=>Promise<A>, right:()=>Promise<B>): Promise<[A,B]> {
  return Promise.all([left(), right()]);
}
```

## Restored

The airfield receives both parts in the expected positions.
