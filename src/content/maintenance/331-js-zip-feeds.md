---
id: maintenance-js-zip-feeds
language: javascript
title: Pair two sensor feeds
system: Lazy belt
symbol: instrument
scene: tests
skills: js-iterators
reviewSkill: js-iterators
prerequisite: js-page-archive
---

## Briefing

Wind and temperature arrive as separate feeds. When the wind feed ends early, the pairing step invents readings of `undefined`.

## Objective

Write a generator `zip(a, b)` that yields `[x, y]` pairs from the iterables `a` and `b` in step. Stop as soon as either one runs out.

## Concept

Call `next()` on two iterators yourself and check `done` on both.

## Hints

1. `a[Symbol.iterator]()` gives you an iterator for `a`.
2. Check `done` on both results before yielding.

## Starter

```javascript
function* zip(a, b) {
  const right = b[Symbol.iterator]();
  for (const x of a) {
    yield [x, right.next().value];
  }
}
```

## Checks

```javascript
await expect("Pair readings in order", () => [...get("zip")([1, 2], ["N", "E"])], [[1, "N"], [2, "E"]]);
await expect("Stop when the second feed ends", () => [...get("zip")([1, 2, 3], ["N"])], [[1, "N"]]);
```

## Hidden checks

```javascript
await expect("Stop when the first feed ends", () => [...get("zip")(["x"], [5, 6])], [["x", 5]]);
await expect("Pair an endless feed with a short one", () => {
  function* ticks() { for (let t = 0; ; t++) { if (t > 50) throw new Error("read too far ahead"); yield t; } }
  return [...get("zip")(ticks(), "ab")];
}, [[0, "a"], [1, "b"]]);
```

## Solution

```javascript
function* zip(a, b) {
  const left = a[Symbol.iterator]();
  const right = b[Symbol.iterator]();
  while (true) {
    const x = left.next();
    if (x.done) return;
    const y = right.next();
    if (y.done) return;
    yield [x.value, y.value];
  }
}
```

## Restored

The weather log stops where the wind feed stops.
