---
id: maintenance-ts-pair-command
language: typescript
kind: code
title: Rewire a command panel
system: Packing bench
symbol: equipment
scene: tests
skills: ts-events
reviewSkill: ts-events
prerequisite: ts-apply-cargo
---

## Briefing

A panel sends a text caption to a numeric dial.

## Objective

Define `Command<M>` as a union of objects `{kind: K; value: M[K]}` for each key K. Implement `renderCommand(c: Command<{dial:number;caption:string}>): string` as kind=value.

## Concept

The tag and value must come from the same key in the mapped type.

## Hints

1. Index the mapped object by keyof M to obtain a union.
2. `{ [K in keyof M]: { kind: K; value: M[K] } }[keyof M]` builds one object type per key, then joins them into a union.

## Starter

```typescript
type Command<M> = {kind:keyof M; value:M[keyof M]};
function renderCommand(c: Command<{dial:number;caption:string}>): string {
  return `${c.kind}=${c.value}`;
}
```

## Checks

```javascript
expectType("Accept a valid input", "const _c: Command<{a:boolean}> = {kind:'a',value:true};");
expectTypeError("Reject a mismatched input", "renderCommand({kind:'dial',value:'hi'});");
expect("Show a zero setting",()=>get("renderCommand")({kind:"dial",value:0}),"dial=0");
```

## Hidden checks

```javascript
expect("Preserve captions",()=>get("renderCommand")({kind:"caption",value:"a=b"}),"caption=a=b");
```

## Solution

```typescript
type Command<M> = { [K in keyof M]: {kind: K; value: M[K]} }[keyof M];
function renderCommand(c: Command<{dial:number;caption:string}>): string {
  return `${c.kind}=${c.value}`;
}
```

## Restored

The panel rejects crossed commands.
