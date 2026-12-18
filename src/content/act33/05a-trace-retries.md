---
id: ts-trace-retries
language: typescript
kind: predict
title: Trace a duplicate delivery
system: Reconciliation desk
symbol: controller
scene: console
skills: ts-replay, reading-code
---

## Briefing

The link reconnects. Two records share a receipt number and two share an amount.

## Objective

Predict each printed total. Track which receipt numbers the desk has already seen.

## Concept

A Set records unique values. A receipt number identifies a delivery. Two equal amounts can represent different deliveries.

## Hints

1. Write down the contents of seen after each iteration.
2. The log prints once per record, including retries.

## Program

```typescript
const log: [string, number][] = [["a",3], ["a",8], ["b",3]];
const seen = new Set<string>();
let total = 0;
for (const [id, amount] of log) {
  if (!seen.has(id)) {
    seen.add(id);
    total += amount;
  }
  console.log(total);
}
```

## Output

```text
3
3
6
```

## Restored

The duplicate receipt is clipped to the original.
