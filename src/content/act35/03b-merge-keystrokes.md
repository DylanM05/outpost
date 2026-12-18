---
id: js-merge-keystrokes
kind: code
language: javascript
title: Undo a word, not a letter
system: Undo desk
symbol: controller
scene: tests
skills: js-history
---

## Briefing

The field notes editor saves an undo step for every key press, so undoing a sentence takes forty clicks. A fix grouped key presses by time, but a surveyor who types steadily for a few seconds still needs several undos to remove one sentence.

## Objective

Write `createNotes()`. It returns an object with:

- `type(text, at)`: appends `text` to the note. `at` is a time in milliseconds. If the previous step was typing and this key press comes no more than 1000 ms after the previous key press, add it to that step. Otherwise start a new step.
- `clear(at)`: empties the note as its own step.
- `undo()`: reverts the most recent step and returns the note. With nothing to undo, it returns the note unchanged.
- `text()`: the current note.

`clear` and `undo` both end the current run of typing.

## Concept

Merging edits means not saving a new undo point. Save the note's value when a run starts, and skip saving while the run continues. Each new key press is compared with the one just before it, so steady typing stays in one step no matter how long it lasts.

## Hints

1. Run the starter and follow the times in the failing check.
2. Which time should the next key press be compared with?

## Starter: guided

```javascript
function createNotes() {
  let note = "";
  const past = [];
  let runStart = null;
  return {
    type(text, at) {
      if (runStart === null || at - runStart > 1000) {
        past.push(note);
        runStart = at;
      }
      note += text;
    },
    clear(at) {
      past.push(note);
      note = "";
      runStart = null;
    },
    undo() {
      if (past.length > 0) note = past.pop();
      runStart = null;
      return note;
    },
    text: () => note,
  };
}
```

## Starter: standard

```javascript
function createNotes() {
  let note = "";
  // Save an undo point only when a new step starts.
  return {
    type(text, at) { note += text; },
    clear(at) { note = ""; },
    undo() { return note; },
    text: () => note,
  };
}
```

## Starter: challenge

```javascript

```

## Checks

```javascript
await expect("Append typed text", () => {
  const n = get("createNotes")();
  n.type("Fog", 0);
  n.type(" lifting", 300);
  return n.text();
}, "Fog lifting");
await expect("Start a new step after a pause", () => {
  const n = get("createNotes")();
  n.type("Ridge", 0);
  n.type(" camp", 2500);
  return n.undo();
}, "Ridge");
await expect("Keep a clear as its own step", () => {
  const n = get("createNotes")();
  n.type("a", 0);
  n.clear(100);
  n.type("b", 200);
  return [n.undo(), n.undo(), n.undo()];
}, ["", "a", ""]);
await expect("Keep steady typing in one step", () => {
  const n = get("createNotes")();
  n.type("S", 0);
  n.type("u", 800);
  n.type("m", 1600);
  n.type("mit", 2400);
  return n.undo();
}, "");
```

## Hidden checks

```javascript
await expect("Undo leaves an empty history alone", () => {
  const n = get("createNotes")();
  const initial = n.undo();
  n.type("a", 0);
  return [initial, n.undo(), n.undo(), n.text()];
}, ["", "", "", ""]);

await expect("End a run after undo", () => {
  const n = get("createNotes")();
  n.type("a", 0);
  n.type("b", 100);
  n.undo();
  n.type("c", 200);
  return [n.undo(), n.text()];
}, ["", ""]);
await expect("Treat exactly one second as the same run", () => {
  const n = get("createNotes")();
  n.type("x", 0);
  n.type("y", 1000);
  n.type("z", 2001);
  return [n.undo(), n.undo()];
}, ["xy", ""]);
```

## Solution

```javascript
function createNotes() {
  let note = "";
  const past = [];
  let lastKey = null;
  return {
    type(text, at) {
      if (lastKey === null || at - lastKey > 1000) past.push(note);
      lastKey = at;
      note += text;
    },
    clear(at) {
      past.push(note);
      note = "";
      lastKey = null;
    },
    undo() {
      if (past.length > 0) note = past.pop();
      lastKey = null;
      return note;
    },
    text: () => note,
  };
}
```

## Restored

One undo removes the last burst of typing, however long it was.
