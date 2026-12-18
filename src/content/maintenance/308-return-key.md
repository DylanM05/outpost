---
id: maintenance-ts-return-key
language: typescript
kind: code
title: Return a workshop key
system: Dispatch rail
symbol: controller
scene: tests
skills: ts-transitions
reviewSkill: ts-transitions
prerequisite: ts-route-dispatch
---

## Briefing

A handover from the wrong crew releases a key that is still in use.

## Objective

Define `KeyState` as `{ kind: "free" }` or `{ kind: "held"; crew: string }`. Write `releaseKey(state: KeyState, crew: string): KeyState`. Only the holding crew can free a key. Return the original state for every other request. Never mutate the state.

## Concept

The held variant contains the owner. Narrow the state before comparing the owner with the caller.

## Hints

1. Check both the current kind and the crew name.
2. If either condition fails, return the input object directly. A fresh copy would break the identity check.

## Starter

```typescript
type KeyState = {kind:"free"} | {kind:"held";crew:string};
function releaseKey(state:KeyState, crew:string):KeyState {
  return state.kind === "held" ? {kind:"free"} : state;
}
```

## Checks

```javascript
expectTypeError("A held key needs a crew","const _k: KeyState = {kind:'held'};",2322);
expect("Only release the owner’s key",()=>{const k={kind:"held",crew:"A"},f=get("releaseKey");return [f(k,"B")===k,f(k,"A")];},[true,{kind:"free"}]);
```

## Hidden checks

```javascript
expectType("Accept an available key","const _k: KeyState = releaseKey({kind:'free'},'A');");
expect("Leave a free key unchanged",()=>{const k=Object.freeze({kind:"free"});return get("releaseKey")(k,"A")===k;},true);
```

## Solution

```typescript
type KeyState = {kind:"free"} | {kind:"held";crew:string};
function releaseKey(state:KeyState, crew:string):KeyState {
  return state.kind === "held" && state.crew === crew ? {kind:"free"} : state;
}
```

## Restored

Only the crew that signed out a key can return it.
