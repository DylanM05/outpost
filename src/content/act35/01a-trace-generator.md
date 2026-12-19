---
id: js-trace-generator
kind: predict
language: javascript
title: Trace a paused survey generator
system: Lazy belt
symbol: instrument
scene: console
skills: js-iterators, reading-code
---

## Briefing

The chart room's survey feed is a generator. A new operator expected "start" to print as soon as the feed was created, and spent an hour looking for a broken radio.

## Objective

Mark where the generator pauses and which call resumes it. Include the messages from inside the generator. Type each line exactly as it prints.

## Concept

Calling a generator function runs none of its body. It returns an iterator. Each `next()` runs the body until the next `yield`, then pauses there. A `for...of` loop calls `next()` for you and continues from where the generator is paused. Once the body finishes, every later `next()` returns `{ value: undefined, done: true }`.

## Hints

1. Which line runs before the first `next()`?
2. The loop starts after `"ridge"` has already been taken.
3. A finished generator stays finished.

## Program

```javascript
function* survey() {
  console.log("start");
  yield "ridge";
  console.log("resume");
  yield "lake";
  console.log("end");
}

const route = survey();
console.log("created");
console.log(route.next().value);
for (const stop of route) console.log(stop);
console.log(route.next().done);
```

## Output

```text
created
start
ridge
resume
lake
end
true
```

## Restored

The operator stops waiting for "start" and calls `next()` when the next stop is needed.
