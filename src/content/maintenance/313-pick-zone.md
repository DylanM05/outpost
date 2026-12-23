---
id: maintenance-ts-pick-zone
language: typescript
kind: code
title: Read the first zone
system: Stencil room
symbol: instrument
scene: tests
skills: ts-labels
reviewSkill: ts-labels
prerequisite: ts-read-label
---

## Briefing

The directory returns the innermost room instead of the building.

## Objective

Define `Zone<S extends string>` and `zone(s:string): string` to take the text before the first colon. With no colon keep the whole input.

## Concept

The first delimiter separates the outer zone from its entire path.

## Hints

1. Check what happens when there is no colon.
2. `split(":")` always returns at least one part. The outer zone is the first, and `pop()` takes the last.

## Starter

```typescript
type Zone<S extends string> = S extends `${infer Z}:${string}` ? Z : S;
function zone(s:string): string {
  return s.split(":").pop()!;
}
```

## Checks

```javascript
expectType("Accept a valid input", "const _z: Zone<'a:b:c'> = 'a';");
expectTypeError("Reject a mismatched input", "const _z: Zone<'a:b'> = 'b';");
expect("Take the outer zone",()=>get("zone")("W:3:b"),"W");
```

## Hidden checks

```javascript
expect("Preserve simple and empty zones",()=>["east",":3"].map(get("zone")),["east",""]);
```

## Solution

```typescript
type Zone<S extends string> = S extends `${infer Z}:${string}` ? Z : S;
function zone(s:string): string {
  return s.split(":")[0];
}
```

## Restored

The courier heads to the right building.
