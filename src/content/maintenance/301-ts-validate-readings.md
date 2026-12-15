---
id: maintenance-ts-validate-readings
language: typescript
title: Reject malformed meter records
system: Union rack
symbol: equipment
scene: tests
skills: ts-narrowing-unions
reviewSkill: ts-narrowing-unions
prerequisite: ts-assertion-functions
---

## Briefing

The dashboard accepts any object with a status field. A missing value then crashes the formatter.

## Objective

Repair the type guard `isReading(raw: unknown): raw is Reading`. Accept a reading only when its status is `"ok"` with a finite numeric value or `"offline"` with a nonempty string reason. Reject arrays, nulls and every other status. Extra fields are allowed.

## Concept

A type predicate promises callers they can safely access fields after a successful check.

## Hints

1. Check that the input is an object before looking for its status.
2. Narrow the status first, then verify the required field for that case with the in operator and a type check.

## Starter

```typescript
type Reading = { status: "ok"; value: number } | { status: "offline"; reason: string };

function isReading(raw: unknown): raw is Reading {
  return typeof raw === "object" && raw !== null && "status" in raw;
}
```

## Checks

```javascript
expectType("Narrow unknown input to Reading", "declare const sample: unknown; if (isReading(sample)) { const reading: Reading = sample; }");
expect("Validate both record shapes", () => [
  { status: "ok", value: 0 }, { status: "offline", reason: "ice" },
  { status: "ok" }, { status: "offline", reason: "" }, { status: "other" }
].map(get("isReading")), [true, true, false, false, false]);
```

## Hidden checks

```javascript
expect("Reject non-finite numbers and arrays with extra fields", () => [
  null, Object.assign([], { status: "ok", value: 1 }),
  { status: "ok", value: NaN }, { status: "ok", value: Infinity },
  { status: "ok", value: -3, unit: "C" }, { status: "offline", reason: 3 }
].map(get("isReading")), [false, false, false, false, true, false]);
```

## Solution

```typescript
type Reading = { status: "ok"; value: number } | { status: "offline"; reason: string };

function isReading(raw: unknown): raw is Reading {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw) || !("status" in raw)) return false;
  if (raw.status === "ok") {
    return "value" in raw && typeof raw.value === "number" && Number.isFinite(raw.value);
  }
  return raw.status === "offline" && "reason" in raw && typeof raw.reason === "string" && raw.reason.length > 0;
}
```

## Restored

The formatter now receives a usable reading or an explanation for the outage.
