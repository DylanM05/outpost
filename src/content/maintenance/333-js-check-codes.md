---
id: maintenance-js-check-codes
language: javascript
title: Stop the station-code check from flickering
system: Parse room
symbol: equipment
scene: tests
skills: js-regex
reviewSkill: js-regex
prerequisite: js-parse-position
---

## Briefing

The gate scanner checks station codes such as `KTE-07`. Scanning the same badge twice gives a different answer the second time.

## Objective

Write `isCode(text)` that returns `true` only when the whole of `text` is three upper-case letters, a hyphen and two digits. It must give the same answer every time for the same text.

## Concept

A global regex shared between calls carries `lastIndex` from one call to the next.

## Hints

1. Does a yes-or-no check need the `g` flag?

## Starter

```javascript
const CODE = /^[A-Z]{3}-\d{2}$/g;
function isCode(text) {
  return CODE.test(text);
}
```

## Checks

```javascript
await expect("Accept a valid code", () => get("isCode")("KTE-07"), true);
await expect("Accept the same code twice", () => [get("isCode")("GUL-12"), get("isCode")("GUL-12")], [true, true]);
```

## Hidden checks

```javascript
await expect("Reject near misses", () => ["kte-07", "KTE-7", "KTE-071", " KTE-07", "KT-07"].map(get("isCode")), [false, false, false, false, false]);
```

## Solution

```javascript
const CODE = /^[A-Z]{3}-\d{2}$/;
function isCode(text) {
  return CODE.test(text);
}
```

## Restored

The scanner accepts the same badge on every pass.
