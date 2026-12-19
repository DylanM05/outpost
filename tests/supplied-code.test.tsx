import { history, undo, undoDepth } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Bench, type BenchProps } from "../src/components/Bench";
import {
  foldSupplied,
  initialSupplied,
  suppliedCode,
  suppliedInfoFor,
  taskStart,
  toTask,
  unfoldSupplied,
} from "../src/components/suppliedCode";
import { missions } from "../src/content";
import { parseMission, providedPrefix } from "../src/content/parse";

const helpers = "def helper():\n    return 1\n";
const prefix = providedPrefix(helpers);

function source(withProvided: boolean) {
  return `---
id: demo
title: Demo
system: Demo
symbol: equipment
scene: tests
skills: python-cli
---

## Briefing

B

## Objective

O

## Concept

C

## Hints

1. H
${withProvided ? "\n## Provided\n\n```python\n" + helpers + "```\n" : ""}
## Starter

\`\`\`python
def task():
    pass
\`\`\`

## Checks

\`\`\`python
check("ok", lambda: True)
\`\`\`

## Solution

\`\`\`python
def task():
    return helper()
\`\`\`

## Restored

R
`;
}

function editor(doc: string) {
  const supplied = suppliedCode(prefix);
  const state = EditorState.create({ doc, extensions: [history(), supplied.extension] });
  return { state, field: supplied.field };
}

test("parser exposes the provided prefix that begins every starter and the solution", () => {
  const mission = parseMission(source(true), "demo.md");
  expect(mission.provided).toBe(prefix);
  for (const starter of Object.values(mission.starters)) expect(starter.startsWith(prefix)).toBe(true);
  expect(mission.solution.startsWith(prefix)).toBe(true);
  expect(parseMission(source(false), "demo.md").provided).toBe("");
});

test("bundled missions with ## Provided carry their prefix", () => {
  const withProvided = missions.filter(m => m.provided);
  expect(withProvided.length).toBeGreaterThan(0);
  for (const m of withProvided) {
    for (const starter of Object.values(m.starters)) expect(starter.startsWith(m.provided!)).toBe(true);
  }
});

test("a fresh starter marks the supplied lines and opens at the task", () => {
  const { state, field } = editor(prefix + "def task():\n    pass\n");
  expect(suppliedInfoFor(state, field)).toEqual({ lines: 4, folded: false });
  const start = taskStart(state, field)!;
  expect(state.doc.lineAt(start).text).toBe("def task():");
  const moved = state.update(toTask(state, field)!).state;
  expect(moved.selection.main.head).toBe(start);
  expect(moved.doc.toString()).toBe(state.doc.toString());
});

test("an empty Challenge starter puts the task at the end of the file", () => {
  const { state, field } = editor(prefix);
  expect(taskStart(state, field)).toBe(state.doc.length);
  expect(suppliedInfoFor(state, field)?.lines).toBe(4);
});

test("folding and unfolding change neither the document nor the undo history", () => {
  let { state, field } = editor(prefix + "def task():\n    pass\n");
  state = state.update({ changes: { from: state.doc.length, insert: "# mine\n" } }).state;
  const doc = state.doc.toString(), depth = undoDepth(state);

  state = state.update(foldSupplied(state, field)!).state;
  expect(suppliedInfoFor(state, field)?.folded).toBe(true);
  expect(state.doc.toString()).toBe(doc);
  expect(undoDepth(state)).toBe(depth);

  state = state.update(unfoldSupplied(state, field)!).state;
  expect(suppliedInfoFor(state, field)?.folded).toBe(false);
  expect(state.doc.toString()).toBe(doc);

  // Undo still removes the player's edit, not a fold.
  let undone = state;
  undo({ state, dispatch: tr => { undone = tr.state; } });
  expect(undone.doc.toString()).toBe(prefix + "def task():\n    pass\n");
});

test("edits inside the supplied code keep the task boundary", () => {
  let { state, field } = editor(prefix + "def task():\n    pass\n");
  state = state.update({ changes: { from: 0, insert: "# note\n" } }).state;
  expect(state.doc.lineAt(taskStart(state, field)!).text).toBe("def task():");
  expect(suppliedInfoFor(state, field)?.lines).toBe(5);
  // Typing at the start of the task belongs to the task.
  const start = taskStart(state, field)!;
  state = state.update({ changes: { from: start, insert: "x = 1\n" } }).state;
  expect(state.doc.lineAt(taskStart(state, field)!).text).toBe("x = 1");
});

test("a whole-file replace looks for the prefix again", () => {
  let { state, field } = editor("rewritten helpers\n\ndef task():\n    pass\n");
  expect(suppliedInfoFor(state, field)).toBeNull();
  // Reset code restores the starter.
  state = state.update({ changes: { from: 0, to: state.doc.length, insert: prefix + "def task():\n" } }).state;
  expect(suppliedInfoFor(state, field)).toEqual({ lines: 4, folded: false });
  // Deleting every helper drops the markers instead of guessing.
  state = state.update({ changes: { from: 0, to: taskStart(state, field)! } }).state;
  expect(suppliedInfoFor(state, field)).toBeNull();
});

test("initialSupplied matches the editor for drafts and missions without helpers", () => {
  expect(initialSupplied(prefix + "x", prefix)).toEqual({ lines: 4, folded: false });
  expect(initialSupplied("changed\n" + prefix, prefix)).toBeNull();
  expect(initialSupplied("anything", "")).toBeNull();
  expect(initialSupplied("anything", undefined)).toBeNull();
});

function benchProps(mission: BenchProps["mission"], code: string): BenchProps {
  return {
    mission,
    code,
    edited: false,
    support: { level: "standard", source: "fixed", step: null },
    busy: null,
    runnerStatus: "ready",
    run: null,
    systemOnline: false,
    next: null,
    onEdit() {},
    onReset() {},
    onExecute() {},
    onOpen() {},
    confidence: null,
    onConfidence() {},
    easierStart: null,
    onEasierStart() {},
    onVerdict: () => null,
  };
}

test("the bench shows labelled supplied-code controls only when there are helpers", () => {
  const withHelpers = parseMission(source(true), "demo.md");
  const html = renderToStaticMarkup(<Bench {...benchProps(withHelpers, withHelpers.starters.standard)} />);
  expect(html).toContain('aria-label="Supplied code"');
  expect(html).toContain('aria-expanded="true"');
  expect(html).toContain('aria-controls="editor-demo"');
  expect(html).toContain("Hide supplied code");
  expect(html).toContain("Jump to task");
  expect(html).toContain('id="editor-demo"');

  const plain = parseMission(source(false), "demo.md");
  const none = renderToStaticMarkup(<Bench {...benchProps(plain, plain.starters.standard)} />);
  expect(none).not.toContain("supplied code");
  expect(none).not.toContain("Jump to task");
});
