---
id: maintenance-js-limit-history
language: javascript
title: Cap the undo history
system: Undo desk
symbol: controller
scene: tests
skills: js-history
reviewSkill: js-history
prerequisite: js-merge-keystrokes
---

## Briefing

The handheld units have little memory, so the undo history is capped. When the cap is reached, the unit forgets the most recent change instead of the oldest.

## Objective

Write `createHistory(initial, limit)` with `set(value)`, `undo()` and `get()`. Keep at most `limit` earlier values. When a new change would go over the limit, forget the oldest saved value. `undo()` returns the current value and changes nothing when there is no history.

## Concept

The newest history entry is the one undo needs first.

## Hints

1. Which end of the array holds the oldest value?

## Starter

```javascript
function createHistory(initial, limit) {
  let current = initial;
  const past = [];
  return {
    set(value) {
      past.push(current);
      if (past.length > limit) past.pop();
      current = value;
    },
    undo() {
      if (past.length > 0) current = past.pop();
      return current;
    },
    get: () => current,
  };
}
```

## Checks

```javascript
await expect("Undo within the limit", () => {
  const h = get("createHistory")(0, 3);
  h.set(1);
  h.set(2);
  return [h.undo(), h.undo()];
}, [1, 0]);
await expect("Forget the oldest change at the limit", () => {
  const h = get("createHistory")(0, 2);
  h.set(1);
  h.set(2);
  h.set(3);
  return [h.undo(), h.undo(), h.undo()];
}, [2, 1, 1]);
```

## Hidden checks

```javascript
await expect("Keep no history with a limit of 0", () => {
  const h = get("createHistory")("a", 0);
  h.set("b");
  return h.undo();
}, "b");
```

## Solution

```javascript
function createHistory(initial, limit) {
  let current = initial;
  const past = [];
  return {
    set(value) {
      past.push(current);
      if (past.length > limit) past.shift();
      current = value;
    },
    undo() {
      if (past.length > 0) current = past.pop();
      return current;
    },
    get: () => current,
  };
}
```

## Restored

The handheld keeps the latest changes and drops the oldest.
