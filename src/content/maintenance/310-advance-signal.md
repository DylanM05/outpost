---
id: maintenance-ts-advance-signal
language: typescript
kind: code
title: Advance a platform signal
system: Dispatch rail
symbol: controller
scene: tests
skills: ts-transitions
reviewSkill: ts-transitions
prerequisite: ts-route-dispatch
---

## Briefing

A platform display sometimes jumps from stop straight to go.

## Objective

Define the literal union `Signal` with values `"stop"`, `"wait"` and `"go"`. Implement `advance(signal: Signal, steps: number): Signal` following the cycle stop, wait, go, stop. Steps are nonnegative integers. Zero steps preserve the signal.

## Concept

A complete transition table can assign exactly one successor to each member of a union. Three steps always return to the same signal.

## Hints

1. Use the remainder after division by three to skip full cycles.
2. Start from wait and advance twice by hand. The result should be stop.

## Starter

```typescript
type Signal = "stop" | "wait" | "go";
function advance(signal:Signal, steps:number):Signal {
  const next:Record<Signal,Signal> = {stop:"wait",wait:"go",go:"stop"};
  return next[signal];
}
```

## Checks

```javascript
expectType("Return a known signal","const _s:Signal = advance('stop',1);");
expectTypeError("Reject an unknown signal","advance('slow',2);",2345);
expect("Advance from stop",()=>[0,1,2,3].map(n=>get("advance")("stop",n)),["stop","wait","go","stop"]);
```

## Hidden checks

```javascript
expect("Start at other stages",()=>[get("advance")("go",4),get("advance")("wait",8)],["stop","stop"]);
expectTypeError("Do not widen the union","const _s:Signal = 'green';",2322);
```

## Solution

```typescript
type Signal = "stop" | "wait" | "go";
function advance(signal:Signal, steps:number):Signal {
  const next:Record<Signal,Signal> = {stop:"wait",wait:"go",go:"stop"};
  for (let i = 0; i < steps % 3; i++) signal = next[signal];
  return signal;
}
```

## Restored

Each platform display now passes through wait before showing go.
