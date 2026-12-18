import { expect, test } from "vitest";
import { emptySave, parseSave, reducer } from "../src/game/save";

test("a save from before no-help loads unchanged", () => {
  const old = { ...emptySave(), profile: { experience: "new", background: [], support: "guided" } };
  const raw = JSON.stringify(old);
  expect(parseSave(raw)).toEqual({ ...emptySave(), ...old });
  expect(parseSave(raw)!.noHelp).toBeUndefined();
});

test("a malformed no-help field is dropped, not the whole save", () => {
  const raw = JSON.stringify({ ...emptySave(), drafts: { a: "x" }, noHelp: "yes", blindRun: { region: 3 }, blindHistory: [{}] });
  const loaded = parseSave(raw)!;
  expect(loaded.drafts).toEqual({ a: "x" });
  expect(loaded.noHelp).toBeUndefined();
  expect(loaded.blindRun).toBeUndefined();
  expect(loaded.blindHistory).toBeUndefined();
});

test("set-no-help turns the setting on and off without touching progress", () => {
  const save = { ...emptySave(), drafts: { a: "x" } };
  const on = reducer(save, { type: "set-no-help", enabled: true, timer: false });
  expect(on.noHelp).toEqual({ enabled: true, timer: false });
  expect(on.drafts).toEqual({ a: "x" });
  expect(reducer(on, { type: "set-no-help", enabled: false, timer: false }).noHelp).toEqual({ enabled: false, timer: false });
});

test("bad timestamps and invalid nested stash entries are ignored independently of settings", () => {
  const noHelp = { enabled: true, timer: true };
  const loaded = parseSave(JSON.stringify({
    ...emptySave(), noHelp, noHelpStarted: { a: "yesterday" },
    blindRun: {
      region: "act1", missionIds: ["a"], startedAt: new Date().toISOString(),
      stash: { drafts: { a: 3 }, hintsRevealed: {}, submits: {}, missionSupport: {}, solutionsViewed: {} },
    },
  }))!;
  expect(loaded.noHelp).toEqual(noHelp);
  expect(loaded.noHelpStarted).toBeUndefined();
  expect(loaded.blindRun).toBeUndefined();
});
