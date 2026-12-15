---
id: js-marker-history
kind: code
language: javascript
title: Give the chart table an undo button
system: Undo desk
symbol: controller
scene: tests
skills: js-history
---

## Briefing

Surveyors place markers on the chart table and often change their minds. The undo button works. But after someone undoes a marker and places a different one, Redo brings back the marker they threw away.

## Objective

Write `createHistory(initial)`. It returns an object with:

- `get()`: the current value.
- `set(value)`: makes `value` current. The previous value can be undone.
- `undo()`: steps back one change and returns the current value. With nothing to undo, it changes nothing.
- `redo()`: reapplies the last undone change and returns the current value. With nothing to redo, it changes nothing.
- `canUndo()` and `canRedo()`: booleans.

A `set` after an `undo` discards every change waiting to be redone.

## Concept

Keep two stacks next to the current value. `past` holds earlier values and `future` holds undone ones. Undo moves the current value onto `future` and takes the top of `past`. Redo does the opposite. A new change starts a new branch, so `future` is emptied.

## Hints

1. Run the starter and follow the last check step by step.
2. Which stack should be emptied when a new value arrives?

## Starter: guided

```javascript
function createHistory(initial) {
  let current = initial;
  const past = [];
  const future = [];
  return {
    get: () => current,
    set(value) {
      past.push(current);
      current = value;
    },
    undo() {
      if (past.length > 0) {
        future.push(current);
        current = past.pop();
      }
      return current;
    },
    redo() {
      if (future.length > 0) {
        past.push(current);
        current = future.pop();
      }
      return current;
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
  };
}
```

## Starter: standard

```javascript
function createHistory(initial) {
  let current = initial;
  // Keep past and future stacks.
  return {
    get: () => current,
    set(value) { current = value; },
    undo() { return current; },
    redo() { return current; },
    canUndo: () => false,
    canRedo: () => false,
  };
}
```

## Starter: challenge

```javascript

```

## Checks

```javascript
await expect("Show the latest marker", () => {
  const h = get("createHistory")([]);
  h.set(["camp"]);
  h.set(["camp", "spring"]);
  return h.get();
}, ["camp", "spring"]);
await expect("Undo and redo one step at a time", () => {
  const h = get("createHistory")("empty");
  h.set("camp");
  h.set("spring");
  return [h.undo(), h.undo(), h.undo(), h.redo()];
}, ["camp", "empty", "empty", "camp"]);
await expect("Drop the redo branch after a new marker", () => {
  const h = get("createHistory")("empty");
  h.set("camp");
  h.undo();
  h.set("cairn");
  return [h.redo(), h.canRedo()];
}, ["cairn", false]);
```

## Hidden checks

```javascript
await expect("Report what can be undone and redone", () => {
  const h = get("createHistory")(0);
  const flags = () => [h.canUndo(), h.canRedo()];
  const seen = [flags()];
  h.set(1);
  seen.push(flags());
  h.undo();
  seen.push(flags());
  h.redo();
  seen.push(flags());
  return seen;
}, [[false, false], [true, false], [false, true], [true, false]]);
await expect("Keep separate histories apart", () => {
  const a = get("createHistory")("a0");
  const b = get("createHistory")("b0");
  a.set("a1");
  return [b.undo(), a.undo()];
}, ["b0", "a0"]);
```

## Solution

```javascript
function createHistory(initial) {
  let current = initial;
  const past = [];
  const future = [];
  return {
    get: () => current,
    set(value) {
      past.push(current);
      current = value;
      future.length = 0;
    },
    undo() {
      if (past.length > 0) {
        future.push(current);
        current = past.pop();
      }
      return current;
    },
    redo() {
      if (future.length > 0) {
        past.push(current);
        current = future.pop();
      }
      return current;
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
  };
}
```

## Restored

Redo no longer brings back markers that were replaced.
