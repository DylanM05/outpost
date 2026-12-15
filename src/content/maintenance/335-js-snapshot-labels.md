---
id: maintenance-js-snapshot-labels
language: javascript
title: Undo a renamed label
system: Undo desk
symbol: controller
scene: tests
skills: js-history
reviewSkill: js-history
prerequisite: js-merge-keystrokes
---

## Briefing

Undoing a label rename on the chart does nothing. The history stores the same label object that the rename keeps changing.

## Objective

Write `createLabels(initial)` for an object that maps ids to names. It returns `rename(id, name)`, `undo()` and `get()`. `undo()` restores the labels as they were before the most recent rename and returns them. With nothing to undo, it returns the labels unchanged. Don't modify `initial`.

## Concept

A history of references isn't a history. Save a copy, or build a new object for each change.

## Hints

1. What does `past` hold after two renames?

## Starter

```javascript
function createLabels(initial) {
  let labels = initial;
  const past = [];
  return {
    rename(id, name) {
      past.push(labels);
      labels[id] = name;
    },
    undo() {
      if (past.length > 0) labels = past.pop();
      return labels;
    },
    get: () => labels,
  };
}
```

## Checks

```javascript
await expect("Rename a label", () => {
  const l = get("createLabels")({ a: "camp" });
  l.rename("a", "base");
  return l.get();
}, { a: "base" });
await expect("Undo a rename", () => {
  const l = get("createLabels")({ a: "camp", b: "ford" });
  l.rename("a", "base");
  l.rename("b", "bridge");
  return [l.undo(), l.undo()];
}, [{ a: "base", b: "ford" }, { a: "camp", b: "ford" }]);
```

## Hidden checks

```javascript
await expect("Leave the starting labels untouched", () => {
  const start = { a: "camp" };
  const l = get("createLabels")(start);
  l.rename("a", "base");
  return start;
}, { a: "camp" });
await expect("Undo leaves empty history unchanged", () => {
  const labels = get("createLabels")({ a: "camp" });
  const first = labels.undo();
  labels.rename("a", "base");
  labels.undo();
  return [first, labels.undo(), labels.get()];
}, [{ a: "camp" }, { a: "camp" }, { a: "camp" }]);
```

## Solution

```javascript
function createLabels(initial) {
  let labels = { ...initial };
  const past = [];
  return {
    rename(id, name) {
      past.push(labels);
      labels = { ...labels, [id]: name };
    },
    undo() {
      if (past.length > 0) labels = past.pop();
      return labels;
    },
    get: () => labels,
  };
}
```

## Restored

Undo puts the old label back on the chart.
