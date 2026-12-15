---
id: ts-read-label
language: typescript
kind: code
title: Recover the full crate code
system: Label sorter
symbol: equipment
scene: tests
skills: ts-labels
---

## Briefing

Some crate codes contain slashes. The sorter drops everything after the second slash.

## Objective

Define `CrateOf<S extends string>` to extract everything after the first slash from a literal, or `never` if absent. Implement `readLabel(text: string): string | null` with the same rule, returning null for a missing slash. An empty suffix is valid.

## Concept

In a template pattern, `infer` names the parts on either side of a literal delimiter. At runtime indexOf gives the first delimiter position and returns -1 if absent.

## Hints

1. Try N/A/3. The crate code is A/3.
2. Slice from one position after the first slash.

## Starter: guided

```typescript
type CrateOf<S extends string> = S extends `${infer Bay}/${infer Code}` ? Code : never;
function readLabel(text: string): string | null {
  const split = text.indexOf("/");
  return split < 0 ? null : text.split("/")[1];
}
```

## Starter: standard

```typescript
type CrateOf<S extends string> = string;
function readLabel(text: string): string | null {
  return null;
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Infer the complete suffix", "const _x: CrateOf<'N/A/3'> = 'A/3';");
expectTypeError("Exclude unmarked labels", "const _x: CrateOf<'N'> = 'N';");
expect("Keep nested codes",()=>get("readLabel")("N/A/3"),"A/3");
expect("Recognize missing separators",()=>get("readLabel")("N"),null);
```

## Hidden checks

```javascript
expectTypeError("Discard the bay","const _x: CrateOf<'N/4'> = 'N';");
expect("Allow empty parts",()=>["N/","/a"].map(get("readLabel")),["","a"]);
```

## Solution

```typescript
type CrateOf<S extends string> = S extends `${infer Bay}/${infer Code}` ? Code : never;
function readLabel(text: string): string | null {
  const split = text.indexOf("/");
  return split < 0 ? null : text.slice(split + 1);
}
```

## Restored

The sorter reunites each crate with its full code.
