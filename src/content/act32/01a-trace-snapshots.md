---
id: ts-trace-snapshots
language: typescript
kind: predict
title: Read the night shift log
system: Signal desk
symbol: instrument
scene: console
skills: ts-shapes, reading-code
---

## Briefing

At midnight the operator copied a meter record into the log. The live count rose while the log was open. Which numbers changed?

## Objective

Predict all three output lines. Follow the live record, its read-only view and the copy separately.

## Concept

The mapped type `{ readonly [K in keyof T]: T[K] }` visits each property of T and blocks writes through that view. Assigning a second name still points to the same object. A spread creates a new outer object, but nested values can still be shared.

## Hints

1. Draw one box for the live record and one for the spread copy.
2. Both boxes point to the same labels array.

## Program

```typescript
type View<T> = { readonly [K in keyof T]: T[K] };
const live = { count: 4, labels: ["east"] };
const view: View<typeof live> = live;
const copy = { ...live };
live.count += 2;
live.labels.push("west");
console.log(view.count);
console.log(copy.count);
console.log(copy.labels.join("/"));
```

## Output

```text
6
4
east/west
```

## Restored

The operator marks the labels as shared before handing over the log.
