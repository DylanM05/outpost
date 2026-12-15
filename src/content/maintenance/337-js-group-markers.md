---
id: maintenance-js-group-markers
language: javascript
title: Undo a whole camp in one step
system: Undo desk
symbol: controller
scene: tests
skills: js-history
reviewSkill: js-history
prerequisite: js-merge-keystrokes
---

## Briefing

Placing a camp adds a tent, a fire and a latrine marker. Removing a misplaced camp takes three undo clicks.

## Objective

Write `createBoard()` with `place(marker)`, `group(fn)`, `undo()` and `markers()`. `place` adds a marker as one undo step. `group(fn)` runs `fn`, and every `place` inside it forms a single undo step. `undo()` returns the markers after reverting the latest step. `markers()` returns the current list.

## Concept

Save an undo point when a step starts, not on every change inside it.

## Hints

1. Save the markers once when the group starts.
2. Track whether a group is running, and skip saving inside it.

## Starter

```javascript
function createBoard() {
  let list = [];
  const past = [];
  return {
    place(marker) {
      past.push(list);
      list = [...list, marker];
    },
    group(fn) {
      fn();
    },
    undo() {
      if (past.length > 0) list = past.pop();
      return list;
    },
    markers: () => list,
  };
}
```

## Checks

```javascript
await expect("Undo single markers one at a time", () => {
  const b = get("createBoard")();
  b.place("flag");
  b.place("cairn");
  return b.undo();
}, ["flag"]);
await expect("Undo a grouped camp in one step", () => {
  const b = get("createBoard")();
  b.place("flag");
  b.group(() => {
    b.place("tent");
    b.place("fire");
    b.place("latrine");
  });
  return b.undo();
}, ["flag"]);
```

## Hidden checks

```javascript
await expect("Return to single steps after a group", () => {
  const b = get("createBoard")();
  b.group(() => b.place("tent"));
  b.place("flag");
  return [b.undo(), b.undo()];
}, [["tent"], []]);
await expect("End the group even when it fails", () => {
  const b = get("createBoard")();
  try { b.group(() => { b.place("tent"); throw new Error("storm"); }); } catch {}
  b.place("flag");
  return b.undo();
}, ["tent"]);
```

## Solution

```javascript
function createBoard() {
  let list = [];
  const past = [];
  let grouping = false;
  return {
    place(marker) {
      if (!grouping) past.push(list);
      list = [...list, marker];
    },
    group(fn) {
      past.push(list);
      grouping = true;
      try {
        fn();
      } finally {
        grouping = false;
      }
    },
    undo() {
      if (past.length > 0) list = past.pop();
      return list;
    },
    markers: () => list,
  };
}
```

## Restored

One click removes the misplaced camp.
