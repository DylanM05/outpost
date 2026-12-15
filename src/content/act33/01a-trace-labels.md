---
id: ts-trace-labels
language: typescript
kind: predict
title: Follow a crate through relabeling
system: Stencil room
symbol: instrument
scene: console
skills: ts-labels, reading-code
---

## Briefing

A loader moved a crate after printing its tag. The record shows two different bays.

## Objective

Predict the three lines printed by the scanner.

## Concept

A template literal type such as `bay-${string}` restricts the shape of a string. At runtime a template expression builds a string from the values available when it runs. A function can build another one later.

## Hints

1. Track the bay at each call.
2. The printed tag holds a completed string.

## Program

```typescript
type Bay = "red" | "blue";
let bay: Bay = "red";
function printTag(): `bay-${Bay}` {
  return `bay-${bay}`;
}
const original = printTag();
bay = "blue";
console.log(original);
console.log(printTag());
console.log(original === printTag());
```

## Output

```text
bay-red
bay-blue
false
```

## Restored

The crew finds the original tag under the replacement.
