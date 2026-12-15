---
id: ts-extract-payload
language: typescript
kind: code
title: Read the payload type
system: Schema press
symbol: equipment
scene: tests
skills: ts-shapes
---

## Briefing

The wire carries values inside envelopes. Old heartbeat messages carry only a timestamp.

## Objective

Define `Payload<T>` so a required `payload` field yields its value type. Other types yield `never`. For unions, keep the valid payload types. Implement `unpack<T>(packet: { payload: T }): T` to return the exact stored value.

## Concept

In `T extends { item: infer U } ? U : never`, the compiler infers U from a matching shape. With a union, a conditional on a bare type parameter runs once per member. A branch that yields never contributes nothing to the resulting union.

## Hints

1. Try substituting a number and a string envelope into the same conditional.
2. The function reads one property. It should preserve false and zero.

## Starter: guided

```typescript
type Payload<T> = T extends { payload: infer V } ? unknown : never;
function unpack<T>(packet: { payload: T }): T {
  return packet.payload;
}
```

## Starter: standard

```typescript
type Payload<T> = unknown;
function unpack<T>(packet: {payload:T}): T {
  throw new Error("Read the packet");
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Extract the payload from a union", "const _n: Payload<{payload:number}|{at:string}> = 3;");
expectTypeError("Reject unrelated values", "const _n: Payload<{payload:number}> = '3';",2322);
expect("Read a zero value",()=>get("unpack")({payload:0}),0);
```

## Hidden checks

```javascript
expectType("Missing payloads become never", "declare const _x: Payload<{at:string}>; const _n: never = _x;");
expectTypeError("Preserve the return type", "const _s: string = unpack({payload:false});",2322);
expect("Keep the original object",()=>{const value={x:1};return get("unpack")({payload:value})===value;},true);
```

## Solution

```typescript
type Payload<T> = T extends { payload: infer V } ? V : never;
function unpack<T>(packet: { payload: T }): T {
  return packet.payload;
}
```

## Restored

Heartbeat messages no longer appear as valid readings in the typed feed.
