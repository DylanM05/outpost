---
id: ts-type-erasure-trace
kind: predict
language: typescript
title: Trace TypeScript annotations, tuples, and compile-time type erasure
system: Type bench
symbol: instrument
scene: console
skills: ts-fundamentals, reading-code
---

## Briefing

TypeScript adds a static type system on top of JavaScript. Before your program runs, the TypeScript compiler checks every type annotation, interface, and tuple — then **erases** the type annotations to emit plain JavaScript.

This path teaches types on top of JavaScript. It assumes you can already write JavaScript functions, objects, arrays and classes. If JavaScript is new to you, start with the JavaScript path. If programming is new to you, start with Kestrel Ridge on the Python path. You can switch at any time and keep your progress.

## Objective

Follow the tuple through both power calculations. What can the last line observe at runtime? Type each line exactly as it prints.

## Concept

- `interface` and `type` declarations exist only at compile time — the running program contains no trace of them.
- `readonly [string, number]` declares a fixed-length tuple where index `0` is a `string` and index `1` is a `number`.
- `scale: number = 1` is a default parameter. The function uses `1` when the caller leaves that argument out.
- `: string` after the parameters is the return type. The compiler reports a mismatch before the code runs.
- Checking and erasing are separate steps. Some tools only erase the types, so projects also run the compiler (`tsc --noEmit`) to check them.

## Hints

1. Tuple positions count from 0. Which value sits at each index?
2. Compare the two calls to `formatPower`. Which one leaves out the scale?
3. Tuples exist only in the type system. What kind of value is left at runtime, and what does `typeof` call it?

## Program

```typescript
type SectorPower = readonly [string, number];

function formatPower(kw: number, scale: number = 1): string {
  return `${kw * scale} kW`;
}

const pair: SectorPower = ["north", 42];
console.log(pair[0].toUpperCase());
console.log(formatPower(pair[1]));
console.log(formatPower(pair[1], 2));
console.log(typeof pair, Array.isArray(pair));
```

## Output

```text
NORTH
42 kW
84 kW
object true
```

## Restored

Type bench trace verified — TypeScript enforces static types before execution and erases them cleanly into standard JavaScript.
