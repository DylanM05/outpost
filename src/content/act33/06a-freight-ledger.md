---
id: ts-freight-ledger
language: typescript
kind: code
title: Build a replayable freight ledger
system: Freight office
symbol: controller
scene: tests
skills: ts-labels, ts-events, ts-replay
assessment: true
---

## Briefing

After a blackout, both bays upload their paper logs. Their receipt numbers overlap. One retry can double the load, but discarding a valid receipt can leave a crew short.

## Objective

Build a factory `createLedger()` for two bays. Each ledger starts with both totals at zero.

- Define `Bay` as `"east" | "west"` and `Receipt` as the template literal type for a Bay, a slash and any string. The entire receipt identifies an event.
- Define `Action<M>` as the union of mutable tuples pairing each key K with M[K]. Define `Entry` as `{ id: Receipt; action: Action<{add: number; count: number; note: string}> }`.
- `post(entry: Entry): boolean` accepts a new receipt once and returns true. Return false for a duplicate, even if its action differs. Add increases the bay total, count replaces it, and note only reserves the receipt.
- `replay(entries: readonly Entry[]): number` posts entries in order against the existing ledger and returns the number newly accepted.
- `snapshot(): Readonly<Record<Bay, number>>` returns an independent copy of both totals. Previous snapshots must stay unchanged.

Inputs are already typed. Each ledger owns its receipt history.

## Concept

A batch and a live entry can share a single acceptance rule. Keep the set of receipts and the current totals inside the factory. A prefix check can narrow the choice of bay without casting a split string.

## Hints

1. Try east/1 and west/1 before retrying east/1.
2. Record the receipt even when a note leaves the total unchanged.
3. Count successful posts during replay.

## Starter

```typescript
// Define Bay, Receipt, Action<M> and Entry.
function createLedger() {
  // Keep the totals and receipt history here.
  throw new Error("Connect the freight office");
}
```

## Checks

```javascript
expectType("Expose all three operations","const _l = createLedger(); declare const _r: readonly Entry[]; const _b: boolean = _l.post({id:'east/1',action:['add',2]}); const _n: number = _l.replay(_r); const _s: Record<Bay,number> = _l.snapshot();");
expectTypeError("Reject unknown bays","const _id: Receipt = 'north/1';");
expectTypeError("Keep action tags paired with payloads","const _a: Action<{add:number; note:string}> = ['note',2];");
expectTypeError("Protect snapshots","createLedger().snapshot().east = 1;",2540);
expect("Keep both bays and old snapshots separate",()=>{
  const l=get("createLedger")(), before=l.snapshot();
  const n=l.replay([{id:"east/1",action:["add",3]},{id:"west/1",action:["add",4]}]);
  return [before,n,l.snapshot()];
},[{east:0,west:0},2,{east:3,west:4}]);
expect("Count each receipt once across live posts and batches",()=>{
  const l=get("createLedger")(), a={id:"east/a",action:["add",3]};
  return [l.post(a),l.replay([a,a]),l.post(a),l.snapshot().east];
},[true,0,false,3]);
expect("Apply counts in filing order",()=>{
  const l=get("createLedger")();
  l.replay([{id:"west/z",action:["count",5]},{id:"west/a",action:["add",2]}]);
  return l.snapshot().west;
},7);
```

## Hidden checks

```javascript
expectType("Support a different action map","const _a: Action<{flag:boolean}> = ['flag',true]; const _r: Receipt = 'west/a/b';");
expectTypeError("Check the public method too","createLedger().post({id:'west/1',action:['count','4']});");
expectTypeError("Require the separator","const _r: Receipt = 'east';");
expectTypeError("Limit the bay union","const _b: Bay = 'south';");
expect("Reserve note IDs and isolate ledger instances",()=>{
  const make=get("createLedger"), a=make(),b=make();
  const r=Object.freeze([{id:"west/a/b",action:["note","5"]},{id:"west/a/b",action:["add",5]},{id:"west/a/c",action:["add",2]}]);
  return [a.replay(r),a.replay(r),b.replay(r),a.snapshot().west,b.snapshot().west];
},[2,0,2,2,2]);
expect("Reset a nonempty bay to zero",()=>{
  const l=get("createLedger")();
  l.post({id:"east/1",action:["add",7]});
  return [l.replay([{id:"east/2",action:["count",0]}]),l.snapshot().east,l.replay([])];
},[1,0,0]);
```

## Solution

```typescript
type Bay = "east" | "west";
type Receipt = `${Bay}/${string}`;
type Action<M> = { [K in keyof M]: [K, M[K]] }[keyof M];
type Entry = { id: Receipt; action: Action<{add: number; count: number; note: string}> };

function createLedger() {
  const totals: Record<Bay, number> = {east: 0, west: 0};
  const seen = new Set<Receipt>();
  function post({id, action}: Entry): boolean {
    if (seen.has(id)) return false;
    seen.add(id);
    const bay = id.startsWith("east/") ? "east" : "west";
    const [tag, value] = action;
    if (tag === "add") totals[bay] += value;
    if (tag === "count") totals[bay] = value;
    return true;
  }
  function replay(entries: readonly Entry[]): number {
    let accepted = 0;
    for (const entry of entries) if (post(entry)) accepted++;
    return accepted;
  }
  function snapshot(): Readonly<Record<Bay, number>> {
    return { ...totals };
  }
  return { post, replay, snapshot };
}
```

## Restored

The paper logs run through twice. The second pass accepts zero entries and both bays balance.
