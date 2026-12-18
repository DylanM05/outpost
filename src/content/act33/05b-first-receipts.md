---
id: ts-first-receipts
language: typescript
kind: code
title: Keep the first receipt
system: Reconciliation desk
symbol: controller
scene: tests
skills: ts-replay
---

## Briefing

A replay includes corrected quantities under old receipt IDs. The audit requires the original version.

## Objective

Implement `firstReceipts<T extends {id: string}>(rows: readonly T[]): T[]`. Return a fresh array of the first record for each ID in input order. Preserve the original objects and all extra fields.

## Concept

A Map stores one value per key. Setting an existing key replaces its value while keeping its position. Check membership before writing.

## Hints

1. Try two versions of one receipt.
2. Use map.has(row.id) to protect the original.

## Starter: guided

```typescript
function firstReceipts<T extends {id: string}>(rows: readonly T[]): T[] {
  const byId = new Map<string,T>();
  for (const row of rows) {
    byId.set(row.id, row);
  }
  return Array.from(byId.values());
}
```

## Starter: standard

```typescript
function firstReceipts<T extends {id: string}>(rows: readonly T[]): T[] {
  return [...rows];
}
```

## Starter: challenge

```typescript

```

## Checks

```javascript
expectType("Keep extra fields","const _n: number = firstReceipts([{id:'a',n:1}] as const)[0].n;");
expectTypeError("Require a string ID","firstReceipts([{id:1}]);");
expect("Keep the first version",()=>get("firstReceipts")([{id:"a",n:1},{id:"a",n:2}])[0].n,1);
```

## Hidden checks

```javascript
expect("Preserve order and references",()=>{const a={id:"z"},b={id:"a"},rows=Object.freeze([a,b,a]);const out=get("firstReceipts")(rows);return [out!==rows,out.length,out[0]===a,out[1]===b];},[true,2,true,true]);
expect("Start each call fresh",()=>get("firstReceipts")([]),[]);
```

## Solution

```typescript
function firstReceipts<T extends {id: string}>(rows: readonly T[]): T[] {
  const byId = new Map<string,T>();
  for (const row of rows) {
    if (!byId.has(row.id)) byId.set(row.id, row);
  }
  return Array.from(byId.values());
}
```

## Restored

The audit trail now shows exactly what the desk accepted.
