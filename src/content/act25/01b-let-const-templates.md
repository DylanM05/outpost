---
id: let-const-templates
language: javascript
title: Format telemetry alerts with const, template literals, and defaults
system: Console bench
symbol: instrument
scene: tests
skills: js-fundamentals
---

## Briefing

The ridge just reported a temperature of zero. Dispatch sees `N/A` and sends a crew to replace a working sensor. Repair the display so it distinguishes zero from a missing reading.

## Concept

JavaScript treats `0` as false in a condition. A test like `if (reading)` takes the same branch for zero and a missing reading. Check which values mean “missing” before choosing a fallback.

A template literal uses backticks and inserts expressions inside a dollar sign and braces. A default parameter supplies a value when the caller leaves an argument out or passes `undefined`.

```javascript
function label(room, count = 1) {
  const tag = room.toUpperCase();
  return `[${tag}] ${count}`;
}
```

Use `const` for a name you won't reassign. To bound a number, apply `Math.max` to enforce the lower limit, then `Math.min` to enforce the upper limit.

## Objective

Implement two functions.

1. `formatAlert(site, reading, unit = "C")` returns the uppercase site in brackets, a space, and the reading with its unit. For example, `formatAlert("ridge", 0)` returns `"[RIDGE] 0C"`. For `null` or `undefined`, the result should be `"[RIDGE] N/A"` for that site.
2. `clampReading(value, min = 0, max = 100)` returns the nearest bound when a number falls outside the range. Keep numbers inside the range unchanged. Throw `new TypeError("value must be a number")` for `NaN` and non-numbers.

## Hints

1. Compare the results for `0` and `null`. The first needs its unit. The second should show only `N/A`.
2. The condition `reading === null || reading === undefined` covers both missing cases.
3. Check `typeof value` and `Number.isNaN(value)` before applying the bounds.

## Starter: guided

```javascript
function formatAlert(site, reading, unit = "C") {
  // Run this, then repair the condition that drops the zero reading.
  const value = reading ? `${reading}${unit}` : "N/A";
  return `[${site.toUpperCase()}] ${value}`;
}

function clampReading(value, min = 0, max = 100) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new TypeError("value must be a number");
  }
  return Math.min(max, Math.max(min, value));
}
```

## Starter: standard

```javascript
function formatAlert(site, reading, unit = "C") {
  const value = reading ? `${reading}${unit}` : "N/A";
  return `[${site.toUpperCase()}] ${value}`;
}

function clampReading(value, min = 0, max = 100) {
}
```

## Starter: challenge

```javascript
```

## Checks

```javascript
expect("formats numeric reading with default unit", () => get("formatAlert")("ridge", 18), "[RIDGE] 18C");
expect("preserves zero reading instead of falling back", () => get("formatAlert")("ridge", 0, "kW"), "[RIDGE] 0kW");
expect("uses N/A for null or undefined", () => get("formatAlert")("north", null), "[NORTH] N/A");
expect("clamps readings within bounds", () => [
  get("clampReading")(-5),
  get("clampReading")(42),
  get("clampReading")(150, 0, 120),
], [0, 42, 120]);
```

## Hidden checks

```javascript
expect("handles undefined reading", () => get("formatAlert")("bay", undefined, "V"), "[BAY] N/A");
expectThrows("rejects NaN with TypeError", () => get("clampReading")(NaN), "TypeError");
expectThrows("rejects string with TypeError", () => get("clampReading")("10"), "TypeError");
```

## Solution

```javascript
function formatAlert(site, reading, unit = "C") {
  const value = reading === null || reading === undefined ? "N/A" : `${reading}${unit}`;
  return `[${site.toUpperCase()}] ${value}`;
}

function clampReading(value, min = 0, max = 100) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new TypeError("value must be a number");
  }
  return Math.min(max, Math.max(min, value));
}
```

## Restored

The console bench now formats JavaScript telemetry alerts cleanly without falsy-zero bugs.
