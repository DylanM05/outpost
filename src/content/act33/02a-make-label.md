---
id: ts-make-label
language: typescript
kind: code
title: Pair a bay with a crate
system: Label sorter
symbol: equipment
scene: tests
skills: ts-labels
---

## Briefing

Two printers use different separators. The scanner expects a slash between the bay and crate.

## Objective

Define `Label<B extends string, C extends string>` for every combination of B and C joined by a slash. Implement `label<B extends string, C extends string>(bay: B, crate: C): Label<B,C>`.

## Concept

Two union slots in one template multiply the choices. Two bays and three crates produce six possible labels.

## Hints

1. Check which part comes first.
2. A slash in the type must appear in the generated text too.

## Starter: guided

```typescript
type Label<B extends string, C extends string> = `${B}/${C}`;
function label<B extends string, C extends string>(bay: B, crate: C): Label<B,C> {
  return `${crate}/${bay}` as Label<B,C>;
}
```

## Starter: standard

```typescript
type Label<B extends string,C extends string> = string;
function label<B extends string,C extends string>(bay:B,crate:C): Label<B,C> {
  return bay;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Retain both literals", "const _x: 'N/8' = label('N','8');");
expectTypeError("Reject unknown crates", "const _x: Label<'N'|'S','8'> = 'N/7';");
expect("Print the bay first",()=>get("label")("S","009"),"S/009");
```

## Hidden checks

```javascript
expectType("Allow cross combinations","const _a: Label<'N'|'S','1'|'2'> = 'S/1';");
expect("Keep both parts",()=>get("label")("West","K-A"),"West/K-A");
```

## Solution

```typescript
type Label<B extends string, C extends string> = `${B}/${C}`;
function label<B extends string, C extends string>(bay: B, crate: C): Label<B,C> {
  return `${bay}/${crate}`;
}
```

## Restored

Both printers now feed the same scanner.
