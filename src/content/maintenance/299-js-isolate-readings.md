---
id: maintenance-js-isolate-readings
language: javascript
title: Keep partial sensor readings
system: Async bay
symbol: equipment
scene: tests
skills: js-async
reviewSkill: js-async
prerequisite: promise-all-concurrency
---

## Briefing

One offline probe blanks the entire dashboard. The crew still needs readings from the working probes.

## Objective

Change `readProbes(ids, read)` to start all reads concurrently. Call `read(id)` once per entry, including duplicates. Return the readings in input order. Substitute `null` for a thrown error or rejected promise. Keep valid zero readings.

## Concept

A failed reading belongs to a single probe. Other probes can still finish.

## Hints

1. Handle failures inside each mapped task so the outer promise can succeed.
2. Within an async callback, await the reading inside a try block to catch both kinds of failure.

## Starter

```javascript
async function readProbes(ids, read) {
  return Promise.all(ids.map(id => read(id)));
}
```

## Checks

```javascript
await expect("Keep zero and isolate a rejected read", () =>
  get("readProbes")([0, 1, 2], async id => {
    if (id === 1) throw new Error("offline");
    return id * 10;
  }), [0, null, 20]);
await expect("Continue after a synchronous error", () =>
  get("readProbes")(["a", "b"], id => {
    if (id === "a") throw new Error("unplugged");
    return 12;
  }), [null, 12]);
```

## Hidden checks

```javascript
await expect("Read repeated probes concurrently and preserve their positions", async () => {
  let active = 0, peak = 0, calls = 0;
  const values = await get("readProbes")([2, 1, 2], async id => {
    calls++;
    peak = Math.max(peak, ++active);
    await Promise.resolve();
    if (id === 2) await Promise.resolve();
    active--;
    return id;
  });
  return { values, peak, calls };
}, { values: [2, 1, 2], peak: 3, calls: 3 });
await expect("Handle an empty panel", () => get("readProbes")([], () => 1), []);
```

## Solution

```javascript
async function readProbes(ids, read) {
  return Promise.all(ids.map(async id => {
    try {
      return await read(id);
    } catch {
      return null;
    }
  }));
}
```

## Restored

Each offline probe now leaves one blank slot. The other gauges stay live.
