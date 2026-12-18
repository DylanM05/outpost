---
id: ts-trace-cargo
language: typescript
kind: predict
title: Trace the packing slips
system: Packing bench
symbol: equipment
scene: console
skills: ts-events, reading-code
---

## Briefing

The same number appears on a delivery slip and a stock count. They affect inventory differently.

## Objective

Predict the running total after each slip.

## Concept

A union of tuples keeps each tag paired with its payload. Destructuring into constants lets TypeScript narrow the payload when you check the tag.

## Hints

1. Start at two.
2. A count replaces the previous total.

## Program

```typescript
type Slip = ["add", number] | ["count", number] | ["note", string];
const slips: Slip[] = [["add", 4], ["count", 4], ["note", "sealed"]];
let total = 2;
for (const [tag, value] of slips) {
  if (tag === "add") total += value;
  if (tag === "count") total = value;
  console.log(total);
}
```

## Output

```text
6
4
4
```

## Restored

The foreman separates physical counts from deliveries.
