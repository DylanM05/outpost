import { expect, test } from "vitest";
import { allMissions, reviewMissions } from "../src/content";
import { canViewSolution, codeFor, easierStart, hintsUnlocked, lessonStartsOpen, noHelpActive, STUCK_SUBMITS, supportChoice } from "../src/game/rules";
import { emptySave, parseSave, reducer, type SaveData } from "../src/game/save";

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

const byId = (id: string) => allMissions.find(m => m.id === id)!;
const player = (support: NonNullable<SaveData["profile"]>["support"]): SaveData => ({ ...emptySave(), profile: { experience: "new", background: [], support } });

const noHelp = (s: SaveData): SaveData => ({ ...s, noHelp: { enabled: true, timer: false } });

test("no-help starts every code mission at Challenge, ahead of pins and fixed support", () => {
  const save = noHelp({ ...player("guided"), missionSupport: { "restore-power": "guided" } });
  save.profile!.fixedSupport = "guided";
  expect(supportChoice(byId("restore-power"), save, allMissions)).toEqual({ level: "challenge", source: "no-help", step: null });
});

test("turning no-help off brings back the player's pin", () => {
  const save = { ...player("guided"), missionSupport: { "restore-power": "guided" as const }, noHelp: { enabled: false, timer: false } };
  expect(supportChoice(byId("restore-power"), save, allMissions).source).toBe("mission");
});

test("no-help locks hints until the second submission, on any mission", () => {
  const m = byId("restore-power");
  expect(hintsUnlocked(m, noHelp(player("guided")))).toBe(false);
  expect(hintsUnlocked(m, noHelp({ ...player("guided"), submits: { [m.id]: 2 } }))).toBe(true);
});

test("no-help offers no reference solution, no easier start and a closed lesson", () => {
  const m = byId("restore-power");
  const stuck = noHelp({ ...player("guided"), submits: { [m.id]: STUCK_SUBMITS }, hintsRevealed: { [m.id]: m.hints.length } });
  expect(canViewSolution(m, stuck)).toBe(false);
  expect(easierStart(m, stuck, supportChoice(m, stuck, allMissions))).toBeNull();
  expect(lessonStartsOpen(m, stuck, "guided")).toBe(false);
});

test("maintenance calls are unaffected by no-help", () => {
  expect(noHelpActive(reviewMissions[0], noHelp(player("guided")))).toBe(false);
});

test("no-help keeps the shared starter of a mission with one starter", () => {
  const mission = byId("first-fault");
  expect(mission.starters.guided.trim()).not.toBe("");
  expect(codeFor(mission, noHelp(player("guided")), allMissions)).toBe(mission.starters.guided);
});
