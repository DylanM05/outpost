---
id: ts-decode-slip
language: typescript
kind: code
title: Check a slip at intake
system: Weigh station
symbol: instrument
scene: tests
skills: ts-events
---

## Briefing

The scale receives JSON from an old scanner. Some records are incomplete.

## Objective

Define `Incoming` as `["add", number] | ["note", string]`. Implement a type predicate `isSlip(x: unknown): x is Incoming`. Require an array of exactly two elements with the matching tag and payload. Accept zero and empty notes.

## Concept

TypeScript trusts a predicate when narrowing unknown input. Every branch returning true must establish the complete shape.

## Hints

1. Check Array.isArray before reading length.
2. A third element means the scanner sent a different format.

## Starter: guided

```typescript
type Incoming = ["add", number] | ["note", string];
function isSlip(x: unknown): x is Incoming {
  if (!Array.isArray(x) || x.length < 2) return false;
  return (x[0] === "add" && typeof x[1] === "number")
      || (x[0] === "note" && typeof x[1] === "string");
}
```

## Starter: standard

```typescript
type Incoming = ["add", number] | ["note", string];
function isSlip(x: unknown): x is Incoming {
  return Array.isArray(x);
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Narrow unknown input","declare const _x: unknown; if(isSlip(_x)){const _s: Incoming = _x;}");
expectTypeError("Reject numeric notes","const _x: Incoming = ['note',1];");
expect("Recognize valid slips",()=>[["add",0],["note",""]].map(get("isSlip")),[true,true]);
expect("Reject trailing fields",()=>get("isSlip")(["add",3,4]),false);
```

## Hidden checks

```javascript
expect("Accept a nonzero addition and a nonempty note", () =>
  [["add", 7], ["note", "hold"]].map(get("isSlip")), [true, true]);

expect("Reject malformed data",()=>[null,{},["add","1"],["note",3],["other",2],["add"]].map(get("isSlip")),Array(6).fill(false));
expectTypeError("Require a known tag","const _x: Incoming = ['other',2];");
```

## Solution

```typescript
type Incoming = ["add", number] | ["note", string];
function isSlip(x: unknown): x is Incoming {
  if (!Array.isArray(x) || x.length !== 2) return false;
  return (x[0] === "add" && typeof x[1] === "number")
      || (x[0] === "note" && typeof x[1] === "string");
}
```

## Restored

Malformed slips go to the inspection tray.
