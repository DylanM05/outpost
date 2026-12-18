---
id: js-page-archive
kind: code
language: javascript
title: Page through the chart archive
system: Lazy belt
symbol: instrument
scene: tests
skills: js-iterators, js-async
---

## Briefing

The chart archive sends readings in pages over a slow link. Each reply contains `items` and a `next` cursor, which is `null` on the last page. The current reader always loses the final page.

## Objective

Write an async generator `readAll(fetchPage)`. `fetchPage(cursor)` returns a promise of `{ items, next }`. Request the first page with `null`, then pass each `next` cursor to the following request. Yield every item in order, including items on the last page. Request a page only when its items are needed.

## Concept

An `async function*` can `await` and `yield`. The caller reads it with `for await...of`. Because the generator pauses at each `yield`, a caller who stops early never causes another request.

## Hints

1. Run the starter and check which page goes missing.
2. Yield a page's items before deciding whether to stop.

## Starter: guided

```javascript
async function* readAll(fetchPage) {
  let cursor = null;
  while (true) {
    const page = await fetchPage(cursor);
    if (page.next === null) return;
    for (const item of page.items) yield item;
    cursor = page.next;
  }
}
```

## Starter: standard

```javascript
async function* readAll(fetchPage) {
  // Request pages from null, following each next cursor.
}
```

## Starter: challenge

```javascript

```

## Checks

```javascript
const archive = (pages, calls = []) => async cursor => {
  calls.push(cursor);
  return pages[cursor ?? "start"];
};
const pages = {
  start: { items: ["N1", "N2"], next: "p2" },
  p2: { items: ["N3"], next: "p3" },
  p3: { items: ["N4"], next: null },
};
const collect = async iterable => { const out = []; for await (const item of iterable) out.push(item); return out; };

await expect("Start with a null cursor", async () => {
  const calls = [];
  await get("readAll")(archive(pages, calls)).next();
  return calls;
}, [null]);
await expect("Ask for nothing until the first item is needed", async () => {
  const calls = [];
  get("readAll")(archive(pages, calls));
  return calls.length;
}, 0);
await expect("Read every page, including the last", () => collect(get("readAll")(archive(pages))), ["N1", "N2", "N3", "N4"]);
```

## Hidden checks

```javascript
const archive = (pages, calls = []) => async cursor => {
  calls.push(cursor);
  return pages[cursor ?? "start"];
};
const pages = {
  start: { items: ["N1", "N2"], next: "p2" },
  p2: { items: ["N3"], next: "p3" },
  p3: { items: ["N4"], next: null },
};
const collect = async iterable => { const out = []; for await (const item of iterable) out.push(item); return out; };

await expect("Stop requesting when the caller stops", async () => {
  const calls = [];
  for await (const item of get("readAll")(archive(pages, calls))) {
    if (item === "N2") break;
  }
  return calls;
}, [null]);
await expect("Skip over empty pages", () => collect(get("readAll")(archive({
  start: { items: [], next: "b" },
  b: { items: ["only"], next: "c" },
  c: { items: [], next: null },
}))), ["only"]);
```

## Solution

```javascript
async function* readAll(fetchPage) {
  let cursor = null;
  while (true) {
    const page = await fetchPage(cursor);
    for (const item of page.items) yield item;
    if (page.next === null) return;
    cursor = page.next;
  }
}
```

## Restored

The reader returns all four readings and stops as soon as the dashboard has what it needs.
