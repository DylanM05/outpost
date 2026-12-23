---
id: maintenance-ts-switch-light
language: typescript
kind: code
title: Repair the signal switch
system: Packing bench
symbol: equipment
scene: tests
skills: ts-events
reviewSkill: ts-events
prerequisite: ts-apply-cargo
---

## Briefing

A switch treats every explicit setting as on.

## Objective

Define `SwitchOp` as ["toggle"] or ["set", boolean]. Implement `switchLight(on:boolean, op:SwitchOp): boolean` to invert the old value on toggle or use the supplied setting.

## Concept

Tuple tags can distinguish operations with different lengths.

## Hints

1. A false setting is meaningful.
2. After the toggle case, TypeScript knows `op` is the `["set", boolean]` tuple. Its setting is `op[1]`.

## Starter

```typescript
type SwitchOp = ["toggle"] | ["set", boolean];
function switchLight(on:boolean, op:SwitchOp): boolean {
  return op[0] === "toggle" ? !on : true;
}
```

## Checks

```javascript
expectType("Accept a valid input", "switchLight(true,['toggle']);");
expectTypeError("Reject a mismatched input", "switchLight(false,['set']);");
expect("Switch off",()=>get("switchLight")(true,["set",false]),false);
```

## Hidden checks

```javascript
expect("Toggle both ways",()=>[true,false].map(v=>get("switchLight")(v,["toggle"])),[false,true]);
```

## Solution

```typescript
type SwitchOp = ["toggle"] | ["set", boolean];
function switchLight(on:boolean, op:SwitchOp): boolean {
  return op[0] === "toggle" ? !on : op[1];
}
```

## Restored

The signal goes dark on request.
