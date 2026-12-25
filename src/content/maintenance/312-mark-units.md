---
id: maintenance-ts-mark-units
language: typescript
kind: code
title: Print the correct unit
system: Stencil room
symbol: instrument
scene: tests
skills: ts-labels
reviewSkill: ts-labels
prerequisite: ts-read-label
---

## Briefing

An instrument prints every reading as kilograms.

## Objective

Define `Unit` as "kg" or "m" and `Reading<U extends Unit>` as a number immediately followed by U. Implement `formatUnit<U extends Unit>(n:number,u:U): Reading<U>`.

## Concept

A number slot in a template type accepts numeric text.

## Hints

1. Use the supplied unit in the printed string.
2. The type already promises `${number}${U}`. Build the string from both parameters, `n` and `u`.

## Starter

```typescript
type Unit = "kg" | "m";
type Reading<U extends Unit> = `${number}${U}`;
function formatUnit<U extends Unit>(n:number,u:U): Reading<U> {
  return `${n}kg` as Reading<U>;
}
```

## Checks

```javascript
expectType("Accept a valid input", "const _r: Reading<'m'> = formatUnit(3,'m');");
expectTypeError("Reject a mismatched input", "const _r: Reading<'m'> = '3kg';");
expect("Respect metres",()=>get("formatUnit")(0,"m"),"0m");
```

## Hidden checks

```javascript
expect("Keep decimals",()=>get("formatUnit")(1.25,"kg"),"1.25kg");
```

## Solution

```typescript
type Unit = "kg" | "m";
type Reading<U extends Unit> = `${number}${U}`;
function formatUnit<U extends Unit>(n:number,u:U): Reading<U> {
  return `${n}${u}`;
}
```

## Restored

The distance reel reports metres.
