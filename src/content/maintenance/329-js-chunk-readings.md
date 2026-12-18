---
id: maintenance-js-chunk-readings
language: javascript
title: Send the last partial batch
system: Lazy belt
symbol: instrument
scene: tests
skills: js-iterators
reviewSkill: js-iterators
prerequisite: js-page-archive
---

## Briefing

The uplink sends readings in batches. When a shift ends with fewer readings than a full batch, those readings never leave the station.

## Objective

Write a generator `chunk(items, size)` that yields arrays of `size` consecutive items from the iterable `items`. If items are left over at the end, yield them as a shorter final array. Never yield an empty array.

## Concept

A generator can do more work after its loop ends, before it returns.

## Hints

1. What is still in the buffer when the loop finishes?

## Starter

```javascript
function* chunk(items, size) {
  let batch = [];
  for (const item of items) {
    batch.push(item);
    if (batch.length === size) {
      yield batch;
      batch = [];
    }
  }
}
```

## Checks

```javascript
await expect("Yield full batches", () => [...get("chunk")([1, 2, 3, 4], 2)], [[1, 2], [3, 4]]);
await expect("Send the leftover readings", () => [...get("chunk")([1, 2, 3, 4, 5], 2)], [[1, 2], [3, 4], [5]]);
```

## Hidden checks

```javascript
await expect("Yield nothing for no readings", () => [...get("chunk")([], 3)], []);
await expect("Read only one batch ahead", () => {
  let reads = 0;
  function* feed() { for (let i = 0; i < 9; i++) { reads++; yield i; } }
  get("chunk")(feed(), 3).next();
  return reads;
}, 3);
```

## Solution

```javascript
function* chunk(items, size) {
  let batch = [];
  for (const item of items) {
    batch.push(item);
    if (batch.length === size) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length > 0) yield batch;
}
```

## Restored

The final readings of the shift go out in a short batch.
