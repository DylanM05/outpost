import { expect, test } from "vitest";
import { emptySave, parseSave, reducer } from "../src/game/save";

test("a note survives unpinning, replay and backup restore, then disappears when empty", () => {
  const missionId = "wake-terminal";
  const text = "Check quotes\n<x> & text";
  const pinned = reducer(emptySave(), { type: "field-note", missionId, note: { text, pinned: true } });
  const edited = reducer(pinned, { type: "field-note", missionId, note: { text, pinned: false } });
  const replay = reducer(edited, { type: "replay", missionId });
  expect(parseSave(JSON.stringify(replay))?.notebook?.[missionId]).toEqual({ text, pinned: false });
  expect(pinned.notebook?.[missionId]?.pinned).toBe(true);
  expect(reducer(replay, { type: "field-note", missionId, note: { text: "", pinned: false } }).notebook).toEqual({});
  expect(replay.rpg).toBeUndefined();
});

test("invalid notebook and progress records are rejected before reaching the workspace", () => {
  for (const patch of [
    { notebook: { test: { text: 12, pinned: true } } },
    { notebook: { test: { text: "", pinned: "yes" } } },
    { drafts: { test: 123 } }, { completions: { test: [null] } },
    { completions: { test: [{ at: "tomorrow" }] } }, { submits: [] },
  ]) expect(parseSave(JSON.stringify({ ...emptySave(), ...patch }))).toBeNull();
});
