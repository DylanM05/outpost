// Supplied code: the "## Provided" helpers at the top of a starter. The editor
// marks them, can fold them away, and knows where the player's task begins.
// Folding only adds effects, never document changes, so drafts, onChange and
// undo history see exactly what they did before.
import { codeFolding, foldedRanges, foldEffect, unfoldEffect } from "@codemirror/language";
import { EditorSelection, EditorState, StateField, type Extension, type Text, type Transaction } from "@codemirror/state";
import { Decoration, EditorView, WidgetType, type DecorationSet } from "@codemirror/view";

export interface SuppliedInfo {
  // Lines 1..lines are supplied; the task starts on the line after.
  lines: number;
  folded: boolean;
}

interface Region {
  // Document offset where the player's task begins.
  taskStart: number;
}

// The prefix only counts when the document still starts with it; a draft that
// rewrote the helpers loses the markers rather than guessing at them.
function regionFor(doc: Text, prefix: string): Region | null {
  if (!prefix || doc.length < prefix.length || doc.sliceString(0, prefix.length) !== prefix) return null;
  return { taskStart: prefix.length };
}

function replacesWholeDoc(tr: Transaction): boolean {
  let whole = false;
  tr.changes.iterChangedRanges((fromA, toA) => {
    if (fromA === 0 && toA === tr.startState.doc.length) whole = true;
  });
  return whole;
}

// Lines strictly before the task line. Trailing blank separators stay outside
// the fold so the task never hides under the placeholder.
function suppliedLines(doc: Text, region: Region): { count: number; lastCode: number } | null {
  const count = doc.lineAt(region.taskStart).number - 1;
  let lastCode = count;
  while (lastCode > 0 && !doc.line(lastCode).text.trim()) lastCode--;
  return lastCode > 0 ? { count, lastCode } : null;
}

export function suppliedFoldRange(state: EditorState, field: StateField<Region | null>): { from: number; to: number } | null {
  const region = state.field(field, false);
  if (!region) return null;
  const lines = suppliedLines(state.doc, region);
  return lines ? { from: 0, to: state.doc.line(lines.lastCode).to } : null;
}

class LabelWidget extends WidgetType {
  constructor(readonly text: string, readonly kind: "supplied" | "task") {
    super();
  }
  eq(other: LabelWidget) {
    return other.text === this.text && other.kind === this.kind;
  }
  toDOM() {
    const label = document.createElement("div");
    label.className = `cm-supplied-label cm-supplied-label-${this.kind}`;
    label.textContent = this.text;
    return label;
  }
  ignoreEvent() {
    return false;
  }
}

export interface Supplied {
  extension: Extension;
  field: StateField<Region | null>;
}

export function suppliedCode(prefix: string): Supplied {
  const field: StateField<Region | null> = StateField.define<Region | null>({
    create: state => regionFor(state.doc, prefix),
    update(region, tr) {
      if (!tr.docChanged) return region;
      // A reset or support switch replaces the whole file: look again.
      if (replacesWholeDoc(tr)) return regionFor(tr.state.doc, prefix);
      if (!region) return null;
      // Typing at the boundary belongs to the task, so map toward the helpers.
      const taskStart = tr.changes.mapPos(region.taskStart, -1);
      return taskStart > 0 ? { taskStart } : null;
    },
  });

  const decorations = EditorView.decorations.compute([field], state => {
    const region = state.field(field);
    const lines = region && suppliedLines(state.doc, region);
    if (!region || !lines) return Decoration.none;
    const marks = [
      Decoration.widget({
        widget: new LabelWidget(`Supplied code, lines 1–${lines.count}. Already written for you.`, "supplied"),
        block: true,
        side: -1,
      }).range(0),
    ];
    for (let n = 1; n <= lines.count; n++) {
      marks.push(Decoration.line({ class: "cm-supplied" }).range(state.doc.line(n).from));
    }
    const task = state.doc.lineAt(region.taskStart);
    marks.push(
      Decoration.widget({ widget: new LabelWidget("Your task starts here", "task"), block: true, side: -1 }).range(task.from),
    );
    return Decoration.set(marks, true) as DecorationSet;
  });

  // The fold placeholder is a real button, so a click or Enter shows the code again.
  const placeholderDOM = (view: EditorView, onclick: (event: Event) => void) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cm-supplied-fold";
    const info = suppliedInfoFor(view.state, field);
    button.textContent = `Supplied code hidden${info ? `, ${info.lines} lines` : ""}. Show it`;
    button.onclick = onclick;
    return button;
  };

  const extension = [field, decorations, codeFolding({ placeholderDOM })];
  return { extension, field };
}

export function suppliedInfoFor(state: EditorState, field: StateField<Region | null>): SuppliedInfo | null {
  const region = state.field(field, false);
  const lines = region && suppliedLines(state.doc, region);
  if (!lines) return null;
  const range = suppliedFoldRange(state, field)!;
  let folded = false;
  foldedRanges(state).between(range.from, range.to, (from, to) => {
    if (from <= range.to && to >= range.from) folded = true;
  });
  return { lines: lines.count, folded };
}

export function foldSupplied(state: EditorState, field: StateField<Region | null>) {
  const range = suppliedFoldRange(state, field);
  return range ? { effects: foldEffect.of(range) } : null;
}

export function unfoldSupplied(state: EditorState, field: StateField<Region | null>, near?: { from: number; to: number }) {
  const range = near ?? suppliedFoldRange(state, field);
  if (!range) return null;
  const effects: ReturnType<typeof unfoldEffect.of>[] = [];
  foldedRanges(state).between(range.from, range.to, (from, to) => {
    effects.push(unfoldEffect.of({ from, to }));
  });
  return effects.length ? { effects } : null;
}

export function taskStart(state: EditorState, field: StateField<Region | null>): number | null {
  return state.field(field, false)?.taskStart ?? null;
}

// Puts the cursor at the start of the task and scrolls it to the top, leaving
// room above for the "task starts here" label.
export function toTask(state: EditorState, field: StateField<Region | null>) {
  const start = taskStart(state, field);
  if (start === null) return null;
  return {
    selection: EditorSelection.cursor(start),
    effects: EditorView.scrollIntoView(start, { y: "start", yMargin: 48 }),
  };
}

// What the bench shows before the editor has reported anything (first render
// and server markup): the same answer the editor field gives for this code.
export function initialSupplied(code: string, prefix: string | undefined): SuppliedInfo | null {
  if (!prefix) return null;
  const supplied = suppliedCode(prefix);
  const state = EditorState.create({ doc: code, extensions: supplied.extension });
  return suppliedInfoFor(state, supplied.field);
}
