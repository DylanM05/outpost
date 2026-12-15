---
id: maintenance-js-number-stops
language: javascript
title: Number the stops as they arrive
system: Lazy belt
symbol: instrument
scene: tests
skills: js-iterators
reviewSkill: js-iterators
prerequisite: js-page-archive
---

## Briefing

The route display numbers each stop. It waits for the whole route to download before showing stop 1.

## Objective

Write a generator `numbered(items)` that yields `[n, item]` for each item of the iterable `items`, with `n` counting from 1. Read each item only when its pair is requested.

## Concept

Copying an iterable into an array reads every item first.

## Hints

1. Remove the spread and loop over `items` directly.

## Starter

```javascript
function* numbered(items) {
  const all = [...items];
  for (let i = 0; i < all.length; i++) yield [i + 1, all[i]];
}
```

## Checks

```javascript
await expect("Number each stop from 1", () => [...get("numbered")(["camp", "ford"])], [[1, "camp"], [2, "ford"]]);
await expect("Show the first stop before reading the rest", () => {
  let reads = 0;
  function* route() { for (const s of ["a", "b", "c"]) { reads++; yield s; } }
  get("numbered")(route()).next();
  return reads;
}, 1);
```

## Hidden checks

```javascript
await expect("Work on an endless route", () => {
  function* forever() { for (let i = 0; ; i++) { if (i > 50) throw new Error("read too far ahead"); yield i; } }
  const it = get("numbered")(forever());
  return [it.next().value, it.next().value];
}, [[1, 0], [2, 1]]);
```

## Solution

```javascript
function* numbered(items) {
  let n = 0;
  for (const item of items) {
    n++;
    yield [n, item];
  }
}
```

## Restored

Stop 1 appears while the rest of the route is still downloading.
