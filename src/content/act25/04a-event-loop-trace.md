---
id: event-loop-trace
kind: predict
language: javascript
title: Trace the JavaScript event loop: sync, microtasks, and macrotasks
system: Async bay
symbol: equipment
scene: console
skills: js-async, reading-code
---

## Briefing

JavaScript runs on a single thread driven by the **event loop**:
1. All **synchronous** call-stack code runs to completion first.
2. Then **all microtasks** (`Promise.then` callbacks and `await` continuations) drain completely — including new microtasks queued by earlier microtasks!
3. Only after the microtask queue is empty does the next **macrotask** (`setTimeout`) run!

## Objective

Trace the event-loop scheduling below and predict **every line it prints**.

## Concept

A **promise** stands for a result that may arrive later. `Promise.resolve()` is one that has already succeeded. `.then(callback)` queues the callback to run once the promise succeeds and returns another promise for the callback's own result.

A zero-delay timer schedules a later task. Microtasks queued during the current task run before that timer. A chained callback becomes eligible only after the previous promise settles.

## Hints

1. Mark the calls that run before the stack empties.
2. When the first callback starts, which other microtask is already waiting?
3. Add the chained callback to the queue only when its predecessor returns.

## Program

```javascript
console.log("start");

setTimeout(() => {
  console.log("timer");
}, 0);

Promise.resolve()
  .then(() => {
    console.log("read");
  })
  .then(() => {
    console.log("save");
  });

Promise.resolve().then(() => console.log("ping"));
console.log("ready");
```

## Output

```text
start
ready
read
ping
save
timer
```

## Restored

You traced JavaScript's exact call-stack -> microtask -> macrotask event-loop execution order.
