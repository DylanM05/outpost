---
id: promise-all-concurrency
language: javascript
title: Bound async fan-out with a concurrency-limited Promise worker pool
system: Stream rail
symbol: controller
scene: tests
skills: js-async
---

## Briefing

Calling `Promise.all(urls.map(fetch))` on 1,000 URLs starts all 1,000 requests at once, which can overload a server or trip its rate limiter. A **concurrency-limited `mapWithLimit(items, limit, workerFn)`** runs at most `limit` promises at once while returning results in the **exact original input order**.

## Concept

Each worker claims an index before it yields control. While that worker waits, another worker can claim the next item. Saving results by index keeps completion order from changing the output.

## Objective

Implement `async function mapWithLimit(items, limit, workerFn)`:
- Require a positive integer `limit`. Throw a `RangeError` for any other value.
- If `items.length === 0`, return `[]`.
- Start as many workers as there are items, up to `limit`. Whenever a worker finishes, let it take the next unclaimed item.
- Call `workerFn(items[i], i)` once for each item. Store its result at index `i`, even if a later job finishes first.
- Wait for the workers with `Promise.all` and return the results in input order.

## Hints

1. Give each worker the next available index before it awaits the result.
2. Where should the worker put its result if other jobs finish first?

## Starter: guided

```javascript
async function mapWithLimit(items, limit, workerFn) {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("limit must be a positive integer");
  }
  const results = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await workerFn(items[idx], idx);
    }
  }

  // This starts one worker per item. Where should the limit apply?
  const count = items.length;
  await Promise.all(Array.from({ length: count }, () => worker()));
  return results;
}
```

## Starter: standard

```javascript
async function mapWithLimit(items, limit, workerFn) {
}
```

## Starter: challenge

```javascript
```

## Checks

```javascript
await expect("keeps input order even when the second job finishes first", async () =>
  get("mapWithLimit")(["a", "b"], 2, async (value, index) => {
    if (index === 0) await Promise.resolve();
    return value + index;
  }), ["a0", "b1"]);

await expect("runs two jobs at a time when the limit is two", async () => {
  let active = 0;
  let peak = 0;
  const out = await get("mapWithLimit")([4, 1, 3, 2, 5], 2, async (x) => {
    active++;
    peak = Math.max(peak, active);
    await Promise.resolve();
    await Promise.resolve();
    active--;
    return x * 10;
  });
  return { out, peak };
}, { out: [40, 10, 30, 20, 50], peak: 2 });
```

## Hidden checks

```javascript
await expect("handles empty items array", async () => await get("mapWithLimit")([], 3, async (x) => x), []);
await expect("a limit of one runs each job after the previous job finishes", async () => {
  const events = [];
  await get("mapWithLimit")([1, 2, 3], 1, async (item) => {
    events.push(item);
    await Promise.resolve();
    events.push(-item);
  });
  return events;
}, [1, -1, 2, -2, 3, -3]);
await expectThrows("rejects fractional limits", async () => get("mapWithLimit")([1], 1.5, async (x) => x), "RangeError");
await expectThrows("rejects limit < 1", async () => await get("mapWithLimit")([1], 0, async (x) => x), "RangeError");
```

## Solution

```javascript
async function mapWithLimit(items, limit, workerFn) {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("limit must be a positive integer");
  }
  const results = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await workerFn(items[idx], idx);
    }
  }

  const count = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: count }, () => worker()));
  return results;
}
```

## Restored

The stream rail now bounds concurrent Promise fan-out while preserving exact result order.
