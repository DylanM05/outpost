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

The script annex runs on **JavaScript**. Its console bench mixes text and numbers, and JavaScript sometimes converts one to the other without telling you. Learn where that happens before you trust a reading.

This path moves quickly and assumes you already know variables, functions, conditions and loops from some language. If this is your first time programming, start with Kestrel Ridge on the Python path. You can switch paths at any time and keep your progress.

## Objective

Trace the JavaScript snippet below and predict **every line it prints**.

## Concept

`console.log(a, b)` prints its values on one line with a space between them. Text prints without its quotes.

When one operand is a string, `+` joins the operands as text. Subtraction converts strings to numbers. Loose equality may convert values before comparing them, while strict equality requires matching types. Use `===` unless you want the conversion.

`a || b` gives `b` when `a` is falsy. The falsy values include `0`, `""`, `false`, `null`, `undefined` and `NaN`. `a ?? b` gives `b` only when `a` is `null` or `undefined`.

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
