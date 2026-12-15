---
id: maintenance-ts-finish-upload
language: typescript
kind: code
title: Close an upload
system: Dispatch rail
symbol: controller
scene: tests
skills: ts-transitions
reviewSkill: ts-transitions
prerequisite: ts-route-dispatch
---

## Briefing

A second completion notice clears a failed upload.

## Objective

Define `Upload` as `{ phase: "sending" }`, `{ phase: "sent" }` or `{ phase: "failed"; reason: string }`. Write `finishUpload(state: Upload, error?: string): Upload`. Only sending may change. With no error return sent. Any supplied string, even an empty one, means failed with that reason. Keep settled states unchanged by identity.

## Concept

An optional parameter can be undefined. A blank error string is still a supplied value.

## Hints

1. Check the phase before interpreting the error argument.
2. Compare the error argument with undefined explicitly. A truthiness check treats an empty string as missing.

## Starter

```typescript
type Upload = {phase:"sending"} | {phase:"sent"} | {phase:"failed";reason:string};
function finishUpload(state:Upload, error?:string):Upload {
  return error ? {phase:"failed",reason:error} : {phase:"sent"};
}
```

## Checks

```javascript
expectTypeError("Record a failure reason","const _u:Upload = {phase:'failed'};",2322);
expect("Keep the first failure",()=>{const f=get("finishUpload"),s={phase:"sending"},bad=f(s,"ice");return [f(s),bad,f(bad)===bad];},[{phase:"sent"},{phase:"failed",reason:"ice"},true]);
```

## Hidden checks

```javascript
expectType("Allow an omitted error","const _u:Upload = finishUpload({phase:'sending'});");
expect("Preserve an empty error",()=>get("finishUpload")(Object.freeze({phase:"sending"}),""),{phase:"failed",reason:""});
```

## Solution

```typescript
type Upload = {phase:"sending"} | {phase:"sent"} | {phase:"failed";reason:string};
function finishUpload(state:Upload, error?:string):Upload {
  if (state.phase !== "sending") return state;
  return error === undefined ? {phase:"sent"} : {phase:"failed",reason:error};
}
```

## Restored

The first completion notice wins, including a failure with no message.
