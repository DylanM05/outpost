---
id: ts-stamp-bay
language: typescript
kind: code
title: Stamp a destination tag
system: Stencil room
symbol: instrument
scene: tests
skills: ts-labels
---

## Briefing

The printer lowercases every destination. At this yard, A7 and a7 are different bays.

## Objective

Define `Tag<B extends string>` as the literal string type formed by prefixing B with `bay-`. Implement `stamp<B extends string>(bay: B): Tag<B>`. Preserve spelling and case.

## Concept

A template literal type can combine a fixed prefix with a string parameter. For example, Tag<"A" | "B"> should allow exactly "bay-A" and "bay-B". A type assertion can hide a mismatch between the printed text and its declared type.

## Hints

1. Check the output for a mixed-case name.
2. Use the same prefix in the type and the expression.

## Starter: guided

```typescript
type Tag<B extends string> = `bay-${B}`;
function stamp<B extends string>(bay: B): Tag<B> {
  return `bay-${bay.toLowerCase()}` as Tag<B>;
}
```

## Starter: standard

```typescript
type Tag<B extends string> = string;
function stamp<B extends string>(bay: B): Tag<B> {
  return bay;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Keep the exact destination", "const _x: 'bay-red' = stamp('red');");
expectTypeError("Exclude unrelated bays", "const _x: Tag<'red'|'blue'> = 'bay-green';");
expect("Preserve case",()=>get("stamp")("A7"),"bay-A7");
```

## Hidden checks

```javascript
expectType("Allow both destinations","const _a: Tag<'r'|'s'> = 'bay-s';");
expect("Keep punctuation",()=>get("stamp")("a-b"),"bay-a-b");
```

## Solution

```typescript
type Tag<B extends string> = `bay-${B}`;
function stamp<B extends string>(bay: B): Tag<B> {
  return `bay-${bay}`;
}
```

## Restored

The printer keeps the bay code intact.
