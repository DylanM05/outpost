---
id: maintenance-ts-check-alert
language: typescript
kind: code
title: Validate the alarm feed
system: Packing bench
symbol: equipment
scene: tests
skills: ts-events
reviewSkill: ts-events
prerequisite: ts-apply-cargo
---

## Briefing

A malformed alert passed because the intake checked only its first field.

## Objective

Define `AlertRow` as ["level", number] or ["mute", boolean]. Write `isAlert(x:unknown): x is AlertRow` to accept exactly these arrays.

## Concept

A predicate must check the length as well as the field types.

## Hints

1. Test extra fields and invalid payloads.
2. A valid alert has exactly two entries. `x.length < 2` lets longer arrays through.

## Starter

```typescript
type AlertRow = ["level", number] | ["mute", boolean];
function isAlert(x:unknown): x is AlertRow {
  if (!Array.isArray(x) || x.length < 2) return false;
  return (x[0] === "level" && typeof x[1] === "number")
      || (x[0] === "mute" && typeof x[1] === "boolean");
}
```

## Checks

```javascript
expectType("Accept a valid input", "declare const _x: unknown; if(isAlert(_x)){const _a: AlertRow = _x;}");
expectTypeError("Reject a mismatched input", "const _a: AlertRow = ['mute',1];");
expect("Reject trailing data",()=>get("isAlert")(["level",2,3]),false);
```

## Hidden checks

```javascript
expect("Validate the payload",()=>[null,["mute",false],["level",0],["mute",1],["x",2]].map(get("isAlert")),[false,true,true,false,false]);
expect("Reject nonnumeric levels", () => [["level", "3"], ["level", false]].map(get("isAlert")), [false, false]);
```

## Solution

```typescript
type AlertRow = ["level", number] | ["mute", boolean];
function isAlert(x:unknown): x is AlertRow {
  if (!Array.isArray(x) || x.length !== 2) return false;
  return (x[0] === "level" && typeof x[1] === "number")
      || (x[0] === "mute" && typeof x[1] === "boolean");
}
```

## Restored

Only complete alerts reach the bell.
