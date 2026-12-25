---
id: array-pipelines
language: javascript
title: Transform sensor logs with map, filter, reduce, and safe sort
system: Array rack
symbol: equipment
scene: tests
skills: js-fundamentals
---

## Briefing

The array rack needs totals for active sensors and a list of their IDs ranked by power. Other displays still use the original reading order.

## Concept

Three array methods each take a function and leave the original array alone. `filter` keeps the items that pass a test, `map` turns every item into a new one, and `reduce` carries one running result through the whole array:

```javascript
const loads = [4, 7, 2];
loads.filter((n) => n > 3);              // [4, 7]
loads.map((n) => n * 10);                // [40, 70, 20]
loads.reduce((sum, n) => sum + n, 0);    // 13, starting from 0
```

Sorting changes an array in place. Filtering first gives you a fresh array that you can sort safely. The objects inside are still shared with the input. A numeric comparator avoids the default string ordering, which puts 10 before 2.

## Objective

Write `summarizeReadings(records)` where `records` is an array of `{ id, site, watts, active }`:
1. Keep ONLY records where `active === true` and `typeof watts === "number" && watts > 0` (do NOT mutate `records`!).
2. Compute:
   - `totalWatts`: sum of `watts` across active positive records (0 if none).
   - `topIds`: IDs of those surviving records sorted by `watts` **descending**, breaking ties by `id` ascending (`a.id.localeCompare(b.id)`).
   - `bySite`: object mapping each `site` to its total `watts` sum using `reduce`.
3. Return `{ totalWatts, topIds, bySite }`.

## Hints

1. Which array can you sort without changing the input?
2. Compare watts first. When the difference is zero, compare IDs.

## Starter: guided

```javascript
function summarizeReadings(records) {
  const valid = records.filter((r) => r.active === true && typeof r.watts === "number" && r.watts > 0);
  const totalWatts = valid.reduce((sum, r) => sum + r.watts, 0);
  const topIds = [...valid]
    // Equal readings currently keep their input order. Which ID goes first?
    .sort((a, b) => b.watts - a.watts)
    .map((r) => r.id);
  const bySite = valid.reduce((acc, r) => {
    acc[r.site] = (acc[r.site] ?? 0) + r.watts;
    return acc;
  }, {});
  return { totalWatts, topIds, bySite };
}
```

## Starter: standard

```javascript
function summarizeReadings(records) {
}
```

## Starter: challenge

```javascript
```

## Checks

```javascript
expect("breaks ties in watts by ascending ID", () => get("summarizeReadings")([
  { id: "s3", site: "south", watts: 100, active: true },
  { id: "s2", site: "north", watts: 100, active: true },
]).topIds, ["s2", "s3"]);

const sample = [
  { id: "s2", site: "north", watts: 100, active: true },
  { id: "s1", site: "north", watts: 20, active: true },
  { id: "s3", site: "south", watts: 100, active: true },
  { id: "s4", site: "south", watts: 500, active: false },
  { id: "s5", site: "north", watts: -10, active: true },
];
const snap = JSON.stringify(sample);
expect("filters, sums, groups, and sorts numerically without mutating input", () => {
  const res = get("summarizeReadings")(sample);
  return { res, unchanged: JSON.stringify(sample) === snap };
}, {
  res: {
    totalWatts: 220,
    topIds: ["s2", "s3", "s1"],
    bySite: { north: 120, south: 100 },
  },
  unchanged: true,
});
```

## Hidden checks

```javascript
expect("ignores watts that arrive as text", () => get("summarizeReadings")([
  { id: "a", site: "x", watts: "50", active: true },
  { id: "b", site: "x", watts: 5, active: true },
]), { totalWatts: 5, topIds: ["b"], bySite: { x: 5 } });
expect("handles empty input cleanly", () => get("summarizeReadings")([]), {
  totalWatts: 0,
  topIds: [],
  bySite: {},
});
expect("sorts multi-digit watts numerically (9 < 10 < 100)", () => get("summarizeReadings")([
  { id: "a", site: "x", watts: 9, active: true },
  { id: "b", site: "x", watts: 100, active: true },
  { id: "c", site: "x", watts: 10, active: true },
]).topIds, ["b", "c", "a"]);
```

## Solution

```javascript
function summarizeReadings(records) {
  const valid = records.filter((r) => r.active === true && typeof r.watts === "number" && r.watts > 0);
  const totalWatts = valid.reduce((sum, r) => sum + r.watts, 0);
  const topIds = [...valid]
    .sort((a, b) => b.watts - a.watts || a.id.localeCompare(b.id))
    .map((r) => r.id);
  const bySite = valid.reduce((acc, r) => {
    acc[r.site] = (acc[r.site] ?? 0) + r.watts;
    return acc;
  }, {});
  return { totalWatts, topIds, bySite };
}
```

## Restored

The array rack now processes telemetry through clean, immutable functional JavaScript pipelines.
