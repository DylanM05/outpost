import { expect, test } from "vitest";
import { emptyRpgState } from "../src/game/rpg";
import { allMissions, reviewMissions } from "../src/content";
import { canViewSolution, codeFor, easierStart, hintsUnlocked, lessonStartsOpen, noHelpActive, noHelpStats, STUCK_SUBMITS, supportChoice } from "../src/game/rules";
import { emptySave, parseSave, reducer, type Completion, type SaveData } from "../src/game/save";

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
  const pinned = reducer(player("guided"), { type: "pin-support", missionId: "restore-power", support: "guided" });
  const on = reducer(pinned, { type: "set-no-help", enabled: true, timer: false });
  const off = reducer(on, { type: "set-no-help", enabled: false, timer: false });
  expect(supportChoice(byId("restore-power"), on, allMissions).source).toBe("no-help");
  expect(supportChoice(byId("restore-power"), off, allMissions).source).toBe("mission");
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

const done = (overrides: Partial<Completion> = {}): Completion => ({
  support: "challenge", hintsUsed: 0, submits: 1, at: "2026-12-20T10:00:00.000Z", viaAssessment: false, ...overrides,
});

test("a no-help submit marks the mission started, and a pass is recorded with its time", () => {
  const s0 = player("guided");
  const s1 = reducer(s0, { type: "submitted", missionId: "restore-power", passed: false, support: "challenge", alsoRestores: [], noHelp: true, now: "2026-12-20T10:00:00.000Z" });
  expect(s1.noHelpStarted).toEqual({ "restore-power": "2026-12-20T10:00:00.000Z" });
  const s2 = reducer(s1, { type: "submitted", missionId: "restore-power", passed: true, support: "challenge", alsoRestores: [], noHelp: true, seconds: 312 });
  expect(s2.completions["restore-power"].at(-1)).toMatchObject({ noHelp: true, seconds: 312, submits: 2 });
  expect(s2.noHelpStarted!["restore-power"]).toBe("2026-12-20T10:00:00.000Z");
});

test("normal passes record no no-help fields", () => {
  const s = reducer(player("guided"), { type: "submitted", missionId: "restore-power", passed: true, support: "guided", alsoRestores: [] });
  expect(s.completions["restore-power"][0]).not.toHaveProperty("noHelp");
  expect(s.noHelpStarted).toBeUndefined();
});

test("the pass rate counts unfinished attempts and only the latest clean result", () => {
  const save = {
    ...player("guided"),
    noHelpStarted: { a: "2026-12-20T10:00:00.000Z", b: "2026-12-20T10:00:00.000Z", c: "2026-12-20T10:00:00.000Z" },
    completions: { a: [done({ noHelp: true })], b: [done({ noHelp: true, hintsUsed: 1 })] },
  };
  expect(noHelpStats(save)).toEqual({ started: 3, passed: 2, clean: 1 });
});

test("only the latest no-help pass counts, even without a start record", () => {
  const save = { ...emptySave(), completions: { a: [done({ noHelp: true }), done({ noHelp: true, submits: 4 }), done()] } };
  expect(noHelpStats(save)).toEqual({ started: 1, passed: 1, clean: 0 });
});

test("invalid times are omitted and assessment credit never counts as a no-help pass", () => {
  const save = reducer(emptySave(), {
    type: "submitted", missionId: "a", passed: true, support: "challenge", alsoRestores: ["b"], noHelp: true, seconds: -1,
  });
  expect(save.completions.a[0]).not.toHaveProperty("seconds");
  expect(noHelpStats(save)).toEqual({ started: 1, passed: 1, clean: 1 });
});

test("damaged history and start records leave the valid entries intact", () => {
  const at = "2026-12-20T10:00:00.000Z";
  const summary = { region: "act1", startedAt: at, endedAt: at, total: 2, passed: 1, clean: 1 };
  const loaded = parseSave(JSON.stringify({
    ...emptySave(), noHelpStarted: { a: at, b: "oops" }, blindHistory: [summary, null],
  }))!;
  expect(loaded.noHelpStarted).toEqual({ a: at });
  expect(loaded.blindHistory).toEqual([summary]);
});

test("a previous diagnostic scan cannot give clean credit to a no-help pass", () => {
  const rpg = { ...emptyRpgState(), scanActiveFor: "a" };
  const save = reducer({ ...emptySave(), rpg, hintsRevealed: { a: 1 } }, {
    type: "submitted", missionId: "a", support: "challenge", passed: true, noHelp: true, alsoRestores: [],
  });
  expect(save.rpg!.scannedClears).not.toContain("a");
  expect(save.rpg!.scanActiveFor).toBe("a");
  expect(noHelpStats(save).clean).toBe(0);
});

const submit = (save: SaveData, missionId: string, noHelpOn = true) => reducer(save, {
  type: "submitted", missionId, passed: true, support: "challenge", alsoRestores: [], noHelp: noHelpOn,
  now: "2026-12-20T10:00:00.000Z",
});

test("an attempt started with help does not become a no-help pass by switching modes before submitting", () => {
  const guided = reducer(reducer(player("guided"), { type: "edit", missionId: "restore-power", code: "guided draft" }),
    { type: "reveal-hint", missionId: "restore-power" });
  const switched = reducer(guided, { type: "set-no-help", enabled: true, timer: false });
  const passed = submit(switched, "restore-power");
  expect(passed.completions["restore-power"].at(-1)?.noHelp).toBeUndefined();
  expect(noHelpStats(passed)).toEqual({ started: 0, passed: 0, clean: 0 });
  expect(passed.submits["restore-power"]).toBe(1);
  expect(passed.helpedAttempts).toBeUndefined();
});

test("a draft started with help stays excluded after toggling no-help off and on", () => {
  const drafted = reducer(player("guided"), { type: "edit", missionId: "restore-power", code: "draft" });
  const on = reducer(drafted, { type: "set-no-help", enabled: true, timer: false });
  const again = reducer(reducer(on, { type: "set-no-help", enabled: false, timer: false }), { type: "set-no-help", enabled: true, timer: false });
  expect(submit(again, "restore-power").completions["restore-power"].at(-1)?.noHelp).toBeUndefined();
});

test("resetting a helped draft without hints, or replaying, starts a real no-help attempt", () => {
  const drafted = reducer(player("guided"), { type: "edit", missionId: "restore-power", code: "draft" });
  const on = reducer(drafted, { type: "set-no-help", enabled: true, timer: false });
  const reset = reducer(on, { type: "reset-code", missionId: "restore-power" });
  expect(submit(reset, "restore-power").completions["restore-power"].at(-1)?.noHelp).toBe(true);

  const hinted = reducer(reducer(drafted, { type: "reveal-hint", missionId: "restore-power" }), { type: "set-no-help", enabled: true, timer: false });
  expect(submit(reducer(hinted, { type: "reset-code", missionId: "restore-power" }), "restore-power")
    .completions["restore-power"].at(-1)?.noHelp).toBeUndefined();
  const replayed = reducer(submit(hinted, "restore-power"), { type: "replay", missionId: "restore-power" });
  expect(submit(replayed, "restore-power").completions["restore-power"].at(-1)?.noHelp).toBe(true);
});

test("missions opened after no-help is on count, and helped attempts survive a reload", () => {
  const drafted = reducer(player("guided"), { type: "edit", missionId: "restore-power", code: "draft" });
  const on = reducer(drafted, { type: "set-no-help", enabled: true, timer: false });
  const loaded = parseSave(JSON.stringify(on))!;
  expect(submit(loaded, "restore-power").completions["restore-power"].at(-1)?.noHelp).toBeUndefined();
  const fresh = reducer(loaded, { type: "edit", missionId: "other-mission", code: "no help" });
  expect(submit(fresh, "other-mission").completions["other-mission"].at(-1)?.noHelp).toBe(true);
  expect(parseSave(JSON.stringify({ ...on, helpedAttempts: [3, "restore-power"] }))!.helpedAttempts).toEqual(["restore-power"]);
  expect(parseSave(JSON.stringify({ ...on, helpedAttempts: "x" }))!.helpedAttempts).toBeUndefined();
});
