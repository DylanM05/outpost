---
id: maintenance-js-promise-race-fallback
language: javascript
title: Return the first fulfilled Promise value or a fallback if all reject
system: Async bay
symbol: equipment
scene: tests
skills: js-async
reviewSkill: js-async
prerequisite: promise-all-concurrency
---

## Briefing

Each mirror can answer independently. Start all requests together and use the first successful reply. JavaScript provides `Promise.any` for this case. It ignores individual rejections and rejects only when no promise fulfills, including when the input is empty.

## Objective

Write `async function firstOkOrFallback(tasks, fallback)`. Each task is a zero-argument async function. Start all tasks concurrently and return the first value to fulfill, regardless of input order. Return `fallback` if the array is empty or every task rejects.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Build the array of promises by calling every task before awaiting a result.
2. Await `Promise.any` inside a `try` block so the `catch` can return the fallback.

## Starter

```javascript
```

## Checks

```javascript
await expect("returns first fulfilled mirror even when another rejects", async () => {
  return await get("firstOkOrFallback")([
    async () => { throw new Error("down"); },
    async () => "mirror-2",
  ], "offline");
}, "mirror-2");

await expect("returns fallback when all tasks reject", async () => {
  return await get("firstOkOrFallback")([
    async () => { throw new Error("a"); },
    async () => { throw new Error("b"); },
  ], "offline");
}, "offline");
```

## Hidden checks

```javascript
await expect("empty task list returns fallback", async () => await get("firstOkOrFallback")([], "default"), "default");
await expect("starts both mirrors and takes the faster success", async () => {
  const started = [];
  let finishSlow, finishFast;
  const slow = new Promise(resolve => { finishSlow = resolve; });
  const fast = new Promise(resolve => { finishFast = resolve; });
  const result = get("firstOkOrFallback")([
    () => { started.push("slow"); return slow; },
    () => { started.push("fast"); return fast; },
  ], "offline");
  await Promise.resolve();
  const concurrent = started.length === 2;
  finishFast("fast");
  await Promise.resolve();
  finishSlow("slow");
  return [concurrent, await result];
}, [true, "fast"]);
```

## Solution

```javascript
async function firstOkOrFallback(tasks, fallback) {
  if (!tasks.length) return fallback;
  try {
    return await Promise.any(tasks.map((t) => Promise.resolve().then(t)));
  } catch {
    return fallback;
  }
}
```

## Restored

Mirror failover now picks the first healthy Promise and degrades gracefully when all mirrors fail.
