---
id: js-coercion-trace
kind: predict
language: javascript
title: Trace JavaScript strict vs. loose equality and nullish coalescing
system: Console bench
symbol: instrument
scene: console
skills: js-fundamentals, reading-code
---

## Briefing

Welcome to **JavaScript**! Coming from Python, two things surprise engineers first: loose equality (`==`) silently coerces types (so always prefer `===`), and logical OR (`||`) treats `0` and `""` as falsy whereas nullish coalescing (`??`) only falls back on `null` or `undefined`.

## Objective

Trace the JavaScript snippet below and predict **every line it prints**.

## Concept

When one operand is a string, `+` joins the operands as text. Subtraction converts strings to numbers. Loose equality may convert values before comparing them, while strict equality requires matching types.

Logical OR falls back for any falsy value. Nullish coalescing falls back only for `null` and `undefined`.

## Hints

1. Which arithmetic operator can join text?
2. Check the types before each comparison.
3. Which falsy values also count as nullish?

## Program

```javascript
console.log("5" + 1, "5" - 1);
console.log(0 == "0", 0 === "0");
console.log(0 || 10, 0 ?? 10);
console.log(undefined ?? "fallback");
```

## Output

```text
51 4
true false
10 0
fallback
```

## Restored

You traced JavaScript's coercion pitfalls and know why modern JS relies on `===` and `??`.
