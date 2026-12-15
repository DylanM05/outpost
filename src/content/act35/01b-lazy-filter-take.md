---
id: js-lazy-filter-take
kind: code
language: javascript
title: Stop the sensor belt on time
system: Lazy belt
symbol: instrument
scene: tests
skills: js-iterators
---

## Briefing

The depth sensor streams readings until someone stops asking. Each reading costs battery. The dashboard asks for the first two deep readings, but the belt always takes one reading too many.

## Objective

Write two generator functions.

- `filter(items, test)` yields each item from the iterable `items` for which `test(item)` is truthy.
- `take(items, n)` yields the first `n` items of `items`, then stops. It must not request an item after the `n`th, and `take(items, 0)` requests none.

Both must work on endless sources.

## Concept

A `for...of` loop asks for the next item before the loop body runs. If `take` checks its count inside the body, it has already pulled one item too many. Check the count before asking. A `return` inside a generator ends it.

## Hints

1. Run the starter and look at how many readings were taken.
2. Return as soon as the count reaches `n`, right after a `yield`.
3. Handle `n === 0` before the loop starts.

## Starter: guided

```javascript
function* filter(items, test) {
  for (const item of items) {
    if (test(item)) yield item;
  }
}

function* take(items, n) {
  let count = 0;
  for (const item of items) {
    if (count === n) return;
    count++;
    yield item;
  }
}
```

## Starter: standard

```javascript
function* filter(items, test) {
  // Yield the items that pass the test.
}

function* take(items, n) {
  // Yield the first n items without asking for another.
}
```

## Starter: challenge

```javascript

```

## Checks

```javascript
await expect("Keep only matching items", () => [...get("filter")([1, 2, 3, 4], n => n % 2 === 0)], [2, 4]);
await expect("Take the first items", () => [...get("take")(["a", "b", "c"], 2)], ["a", "b"]);
await expect("Chain on an endless source", () => {
  function* depths() { for (let d = 1; ; d++) { if (d > 1000) throw new Error("read too far ahead"); yield d; } }
  return [...get("take")(get("filter")(depths(), d => d % 3 === 0), 3)];
}, [3, 6, 9]);
await expect("Stop reading after the nth item (counts sensor reads)", () => {
  let reads = 0;
  function* sensor() { for (let d = 10; d < 15; d++) { reads++; yield d; } }
  [...get("take")(sensor(), 2)];
  return reads;
}, 2);
```

## Hidden checks

```javascript
await expect("Read nothing for take 0", () => {
  let reads = 0;
  function* sensor() { while (true) { reads++; if (reads > 1000) throw new Error("read too far ahead"); yield reads; } }
  return [[...get("take")(sensor(), 0)], reads];
}, [[], 0]);
await expect("Return a short source in full", () => [...get("take")(new Set(["x", "y"]), 5)], ["x", "y"]);
await expect("Pass falsy matches through", () => [...get("filter")([0, "", null, 7], v => v !== null)], [0, "", 7]);
```

## Solution

```javascript
function* filter(items, test) {
  for (const item of items) {
    if (test(item)) yield item;
  }
}

function* take(items, n) {
  if (n <= 0) return;
  let count = 0;
  for (const item of items) {
    yield item;
    count++;
    if (count === n) return;
  }
}
```

## Restored

The belt takes exactly two readings and powers down.
