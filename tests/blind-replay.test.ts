import { expect, test, vi } from "vitest";
import { missions } from "../src/content";
import {
  blindPassed, blindProgress, blindReplayMissions, canStartBlindReplay,
  campaignContinuation, isRestored, isUnlocked, noHelpActive, shownAsRestored,
} from "../src/game/rules";
import { emptySave, loadSave, parseSave, reducer, storeSave, type Completion, type SaveData } from "../src/game/save";
import { downloadProgress } from "../src/game/saveProtection";

const done = (overrides: Partial<Completion> = {}): Completion => ({
  support: "challenge", hintsUsed: 0, submits: 1, at: "2026-12-01T00:00:00.000Z", viaAssessment: false, ...overrides,
});

test("blind replay is offered only for a finished region with code or predict missions", () => {
  const act1 = blindReplayMissions(missions, "act1");
  expect(act1.length).toBeGreaterThan(0);
  expect(act1.every((m) => m.kind !== "terminal" && !m.reviewSkill)).toBe(true);
  expect(blindReplayMissions(missions, "act3")).toEqual([]);
  const finished = { ...emptySave(), completions: Object.fromEntries(act1.map((m) => [m.id, [done()]])) };
  expect(canStartBlindReplay(missions, finished, "act1")).toBe(true);
  expect(canStartBlindReplay(missions, emptySave(), "act1")).toBe(false);
});

test("a blind run clears the region's work, keeps completions, and gives everything back at the end", () => {
  const ids = blindReplayMissions(missions, "act1").map((m) => m.id);
  const before: SaveData = {
    ...emptySave(),
    completions: Object.fromEntries(ids.map((id) => [id, [done()]])),
    drafts: { [ids[0]]: "my old code", elsewhere: "keep" },
    hintsRevealed: { [ids[0]]: 2 }, submits: { [ids[0]]: 4 },
    missionSupport: { [ids[0]]: "guided" }, solutionsViewed: { [ids[0]]: true },
  };
  const during = reducer(before, { type: "blind-start", region: "act1", missionIds: ids, now: "2026-12-20T10:00:00.000Z" });
  expect(during.drafts).toEqual({ elsewhere: "keep" });
  expect(during.completions).toEqual(before.completions);
  expect(during.currentMission).toBe(ids[0]);

  const reloaded = parseSave(JSON.stringify(during))!;           // tab closed mid-run
  const edited = reducer(reloaded, { type: "edit", missionId: ids[0], code: "blind attempt" });
  const passed = reducer(edited, { type: "submitted", missionId: ids[0], passed: true, support: "challenge", alsoRestores: [], noHelp: true, now: "2026-12-20T10:10:00.000Z" });
  expect(blindProgress(passed)).toEqual({ done: 1, total: ids.length });

  const after = reducer(passed, { type: "blind-end", now: "2026-12-20T10:30:00.000Z" });
  expect(after.drafts).toEqual(before.drafts);
  expect(after.hintsRevealed).toEqual(before.hintsRevealed);
  expect(after.submits).toEqual(before.submits);
  expect(after.missionSupport).toEqual(before.missionSupport);
  expect(after.solutionsViewed).toEqual(before.solutionsViewed);
  expect(after.blindRun).toBeUndefined();
  expect(after.blindHistory).toEqual([{ region: "act1", startedAt: "2026-12-20T10:00:00.000Z", endedAt: "2026-12-20T10:30:00.000Z", total: ids.length, passed: 1, clean: 1 }]);
  expect(after.completions[ids[0]].at(-1)).toMatchObject({ noHelp: true, blind: true });
});

test("a mission in the run shows as unrestored until it is passed blind", () => {
  const ids = blindReplayMissions(missions, "act1").map((m) => m.id);
  const save = reducer({ ...emptySave(), completions: Object.fromEntries(ids.map((id) => [id, [done()]])) },
    { type: "blind-start", region: "act1", missionIds: ids, now: "2026-12-20T10:00:00.000Z" });
  const first = missions.find((m) => m.id === ids[0])!;
  expect(isRestored(save, first.id)).toBe(true);
  expect(shownAsRestored(first, save)).toBe(false);
  expect(isUnlocked(missions, save, missions.indexOf(first))).toBe(true);
});

const start = { type: "blind-start" as const, missionIds: ["a"], region: "act1", now: "2026-12-20T10:00:00.000Z" };

test("cannot replace an active run or start with unrestored missions", () => {
  const save = { ...emptySave(), completions: { a: [done()] } };
  expect(reducer(save, { ...start, missionIds: [] })).toBe(save);
  expect(reducer(save, { ...start, missionIds: ["a", "b"] })).toBe(save);
  const during = reducer(save, start);
  expect(reducer(during, start)).toBe(during);
  expect(canStartBlindReplay(missions, during, "act1")).toBe(false);
});

test("only the first blind pass of this run decides clean credit", () => {
  const first = done({ blind: true, noHelp: true, hintsUsed: 1, at: start.now });
  const during = reducer({ ...emptySave(), completions: { a: [done({ blind: true })] } }, start);
  expect(blindPassed(during, "a")).toBeNull();
  const save = { ...during, completions: { a: [...during.completions.a, first, done({ blind: true, at: start.now })] } };
  expect(blindPassed(save, "a")).toEqual(first);
  expect(reducer(save, { type: "blind-end" }).blindHistory?.[0]).toMatchObject({ passed: 1, clean: 0 });
});

test("continue follows the replay instead of skipping the already restored region", () => {
  const [first, second] = blindReplayMissions(missions, "act1");
  const save = reducer({ ...emptySave(), completions: { [first.id]: [done()], [second.id]: [done()] } },
    { ...start, missionIds: [first.id, second.id] });
  expect(campaignContinuation(missions, save, first)?.id).toBe(second.id);
});

test("restoring a mid-run download keeps live work separate from the original project and drafts", async () => {
  const link = { click() {}, href: "" };
  vi.stubGlobal("document", { createElement: () => link });
  try {
    const original = {
      ...emptySave(), completions: { a: [done()], b: [done()] }, drafts: { a: "saved\n" },
      projectSubmissions: { a: { code: "saved project", at: start.now } }, noHelp: { enabled: false, timer: true },
    };
    const during = reducer(original, { ...start, missionIds: ["a", "b"] });
    const edited = reducer(during, { type: "edit", missionId: "b", code: "discard" });
    const passed = reducer(edited, {
      type: "submitted", missionId: "a", noHelp: true, seconds: 17, now: start.now,
      support: "challenge", alsoRestores: [], passed: true, projectCode: "blind",
      rpgContext: { missionKind: "code", isAssessment: true, region: "act1", system: "Core", completesSystem: false,
        completesRegion: false, dueMaintenanceCount: 0, completedTracksCount: 1, hasRetainedSkill: false, allCampaignRestored: false },
    });
    downloadProgress(passed);
    const restored = parseSave(await (await fetch(link.href)).text())!;
    expect(restored).toEqual(passed);
    expect(restored.completions.a.at(-1)).toMatchObject({ noHelp: true, blind: true, seconds: 17 });
    const after = reducer(restored, { type: "blind-end" });
    expect(after.drafts).toEqual(original.drafts);
    expect(after.projectSubmissions).toEqual(original.projectSubmissions);
    expect(parseSave(JSON.stringify(after))?.blindHistory).toEqual(after.blindHistory);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("local storage resumes an unfinished replay and restores exact originals on early exit", () => {
  const original = {
    ...emptySave(), drafts: { a: "", b: "line 1\n\nline 2\n" }, hintsRevealed: { a: 0 },
    solutionsViewed: { a: false }, completions: { a: [done()], b: [done()] },
  };
  const during = reducer(original, { ...start, missionIds: ["a", "b"] });
  const edited = reducer(during, { type: "edit", missionId: "a", code: "discard on exit" });
  const elsewhere = reducer(edited, { type: "edit", missionId: "other", code: "keep" });
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    setItem: (key: string, value: string) => data.set(key, value),
    getItem: (key: string) => data.get(key) ?? null,
  });
  try {
    expect(storeSave(elsewhere)).toBe(true);
    const loaded = loadSave();
    if (loaded.kind !== "ready") throw new Error("Replay did not load");
    expect(loaded.save.drafts.a).toBe("discard on exit");
    const after = reducer(loaded.save, { type: "blind-end" });
    expect(after.drafts).toEqual({ ...original.drafts, other: "keep" });
    expect(after.hintsRevealed).toEqual(original.hintsRevealed);
    expect(after.solutionsViewed).toEqual(original.solutionsViewed);
    expect(after.completions).toEqual(original.completions);
    expect(after.blindHistory?.[0]).toMatchObject({ passed: 0, clean: 0, total: 2 });
  } finally {
    vi.unstubAllGlobals();
  }
});

test("one damaged count cannot erase the other stashed work", () => {
  const before = {
    ...emptySave(), completions: { a: [done()], b: [done()] }, drafts: { a: "original", b: "also saved" },
    hintsRevealed: { a: 1, b: 2 }, submits: { b: 4 }, missionSupport: { a: "guided" as const },
  };
  const during = reducer(before, { ...start, missionIds: ["a", "b"] });
  during.blindRun!.stash.hintsRevealed.b = 1.5;
  during.blindRun!.stash.drafts.elsewhere = "invalid";
  const loaded = parseSave(JSON.stringify(during))!;
  expect(loaded.blindRun?.stash.hintsRevealed).toEqual({ a: 1 });
  const after = reducer(loaded, { type: "blind-end" });
  expect(after.drafts).toEqual(before.drafts);
  expect(after.submits).toEqual(before.submits);
  expect(after.missionSupport).toEqual(before.missionSupport);
});

test("a malformed run header still gives the player their original code back", () => {
  const before = { ...emptySave(), completions: { a: [done()], b: [done()] }, drafts: { a: "original", elsewhere: "keep" } };
  const during = reducer(before, { ...start, missionIds: ["a", "b"] });
  during.blindRun!.startedAt = "bad";
  const first = reducer(during, { type: "edit", missionId: "a", code: "blind" });
  const edited = reducer(first, { type: "edit", missionId: "b", code: "only in replay" });
  const loaded = parseSave(JSON.stringify(edited))!;
  expect(loaded.blindRun).toBeUndefined();
  expect(loaded.drafts).toEqual(before.drafts);
});

test("an invalid legacy support pin does not silently prevent replay", () => {
  const before = parseSave(JSON.stringify({
    ...emptySave(), completions: { a: [done()] }, drafts: { a: "saved" }, missionSupport: { a: "Guided" },
  }))!;
  const during = reducer(before, start);
  expect(during.blindRun?.stash.missionSupport).toEqual({});
  expect(reducer(during, { type: "blind-end" }).drafts).toEqual(before.drafts);
});

test("clock changes cannot import an earlier blind pass or hide a new one", () => {
  const old = done({ noHelp: true, blind: true, at: "2026-12-21T12:00:00.000Z" });
  const before = { ...emptySave(), completions: { a: [old] } };
  const during = parseSave(JSON.stringify(reducer(before, start)))!;
  expect(blindPassed(during, "a")).toBeNull();
  const passed = reducer(during, {
    type: "submitted", missionId: "a", passed: true, support: "challenge", alsoRestores: [],
    noHelp: true, now: "2026-12-19T10:00:00.000Z",
  });
  expect(blindPassed(passed, "a")).toEqual(passed.completions.a.at(-1));
  expect(reducer(passed, { type: "blind-end" }).blindHistory?.[0].passed).toBe(1);
});

test("replay keeps no-help active on its missions after the global setting is turned off", () => {
  const [first, other] = missions;
  const initial = { ...emptySave(), noHelp: { enabled: true, timer: false }, completions: { [first.id]: [done()] } };
  const during = reducer(initial, { ...start, missionIds: [first.id] });
  const off = reducer(during, { type: "set-no-help", enabled: false, timer: false });
  expect(noHelpActive(first, off)).toBe(true);
  expect(noHelpActive(other, off)).toBe(false);
  expect(noHelpActive(first, reducer(off, { type: "blind-end" }))).toBe(false);
});

test("invalid or missing completion counts fall back to the original run timestamp", () => {
  const before = { ...emptySave(), drafts: { a: "keep" }, completions: { a: [done()] } };
  const during = reducer(before, start);
  const passed = reducer(during, {
    type: "submitted", missionId: "a", passed: true, support: "challenge", alsoRestores: [],
    noHelp: true, now: start.now,
  });
  for (const completionCounts of [undefined, { a: 77 }, "oops"]) {
    const loaded = parseSave(JSON.stringify({ ...passed, blindRun: { ...passed.blindRun, completionCounts } }))!;
    expect(loaded.blindRun?.completionCounts).toBeUndefined();
    expect(blindProgress(loaded)).toEqual({ done: 1, total: 1 });
    expect(reducer(loaded, { type: "blind-end" }).drafts).toEqual(before.drafts);
  }
});

test("blind replay hides saved inspection verdicts and gives them back at the end", () => {
  const save = { ...emptySave(), completions: { a: [done()] }, verdicts: { a: [3], other: [1] } };
  const during = reducer(save, start);
  expect(during.verdicts).toEqual({ other: [1] });
  const flagged = reducer(during, { type: "verdict", missionId: "a", flagged: [], correct: true });
  expect(parseSave(JSON.stringify(flagged))!.blindRun?.stash.verdicts).toEqual({ a: [3] });
  expect(reducer(flagged, { type: "blind-end" }).verdicts).toEqual({ a: [3], other: [1] });
});

test("a run saved before verdicts were stashed still loads and ends", () => {
  const during = reducer({ ...emptySave(), completions: { a: [done()] }, drafts: { a: "mine" } }, start);
  const { verdicts: _, ...oldStash } = during.blindRun!.stash;
  const loaded = parseSave(JSON.stringify({ ...during, blindRun: { ...during.blindRun, stash: oldStash } }))!;
  expect(loaded.blindRun).toBeDefined();
  expect(reducer(loaded, { type: "blind-end" }).drafts).toEqual({ a: "mine" });
});
