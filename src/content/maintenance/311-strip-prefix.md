---
id: maintenance-ts-strip-prefix
language: typescript
kind: code
title: Read a radio channel
system: Stencil room
symbol: instrument
scene: tests
skills: ts-labels
reviewSkill: ts-labels
prerequisite: ts-read-label
---

## Briefing

A display cuts off channel names that contain dots.

## Objective

Define `Channel<S extends string>` to extract the rest of a literal starting with `radio.`, otherwise never. Implement `channel(s: string): string | null` returning that suffix or null.

## Concept

Only the initial prefix has special meaning.

## Hints

1. Keep every character after the first six.
2. `"radio.north.1".split(".")` has three parts, so taking one part loses the rest. `s.slice(6)` keeps everything after the prefix.

## Starter

```typescript
type Channel<S extends string> = S extends `radio.${infer Rest}` ? Rest : never;
function channel(s: string): string | null {
  return s.startsWith("radio.") ? s.split(".")[1] : null;
}
```

## Checks

```javascript
expectType("Accept a valid input", "const _c: Channel<'radio.a.b'> = 'a.b';");
expectTypeError("Reject a mismatched input", "const _c: Channel<'other.a'> = 'a';");
expect("Keep nested names",()=>get("channel")("radio.north.1"),"north.1");
```

## Hidden checks

```javascript
expect("Require the initial prefix",()=>["xradio.a","radio.","radio"].map(get("channel")),[null,"",null]);
```

## Solution

```typescript
type Channel<S extends string> = S extends `radio.${infer Rest}` ? Rest : never;
function channel(s: string): string | null {
  return s.startsWith("radio.") ? s.slice(6) : null;
}
```

## Restored

Relay crews can read the full channel.
