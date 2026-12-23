import { expect, test } from "vitest";
import { missions } from "../src/content";
import { regionMeta, trackOfRegion } from "../src/content/regions";
import { ADDED_TO_FINISHED_ACTS, CATALOG_VERSION, OPENED_BEFORE_CATALOG_2 } from "../src/content/route";
import { adjacentMission, routeProgress } from "../src/game/route";
import { campaignContinuation, canStartBlindReplay, completionEvidence, isUnlocked, regionEntry } from "../src/game/rules";
import { emptySave, parseSave, reducer, type Completion, type SaveData } from "../src/game/save";
// Every mission in play order before catalog 2 (commit 1152dc5), by region.
import catalog1 from "./fixtures-catalog-1.json";

const old = (catalog1 as [string, string[]][]).flatMap(([region, ids]) => ids.map(id => ({ id, region })));
const done = (): Completion[] => [{ support: "standard", hintsUsed: 0, submits: 1, at: "2026-01-01T00:00:00Z", viaAssessment: false }];
const at = (id: string) => missions.findIndex(m => m.id === id);
const open = (save: SaveData, id: string) => isUnlocked(missions, save, at(id));

function current(completed: string[]): SaveData {
  return {
    ...emptySave(),
    profile: { experience: "new", background: [], support: "standard" },
    completions: Object.fromEntries(completed.map(id => [id, done()])),
  };
}
// What a browser holds from before saves recorded a catalog.
function older(completed: string[], extra: object = {}): string {
  const { catalog: _, ...save } = current(completed);
  return JSON.stringify({ ...save, ...extra });
}
const idsOf = (...regions: string[]) => old.filter(m => regions.includes(m.region)).map(m => m.id);

test("no mission from the first catalog was removed", () => {
  expect(old).toHaveLength(919);
  expect(old.filter(m => at(m.id) < 0)).toEqual([]);
});

test("an older save keeps its next mission open at every point, with or without a draft", () => {
  for (const track of new Set(old.map(m => trackOfRegion(m.region)))) {
    const path = old.filter(m => trackOfRegion(m.region) === track);
    path.forEach((mission, i) => {
      for (const drafts of [{}, { [mission.id]: "unfinished" }]) {
        const loaded = parseSave(older(path.slice(0, i).map(m => m.id), { drafts }))!;
        expect(open(loaded, mission.id), mission.id).toBe(true);
        expect(open(parseSave(JSON.stringify(loaded))!, mission.id), mission.id + " after a reload").toBe(true);
      }
    });
  }
});

// Skipping ahead and then redoing setup as a beginner leaves gaps like these.
test.each([
  ["skiff-surface", "wind-styles"], ["skiff-surface", "run-the-post"], ["skiff-surface", "functions-as-values"],
  ["wind-styles", "run-the-post"], ["wind-styles", "functions-as-values"], ["run-the-post", "functions-as-values"],
  ["sync-the-settlements", "connect-the-settlements"],
])("an older save with only %s finished can still open %s", (finished, next) => {
  const save = parseSave(older([finished], { drafts: { [next]: "unfinished" } }))!;
  expect(open(save, next)).toBe(true);
  expect(open(parseSave(JSON.stringify(save))!, next)).toBe(true);
});

test("skipping optional regions doesn't cost an older save its place", () => {
  const main = old.filter(m => trackOfRegion(m.region) === "python" && !regionMeta(m.region).sideProject);
  main.forEach((mission, i) => {
    expect(open(parseSave(older(main.slice(0, i).map(m => m.id)))!, mission.id), mission.id).toBe(true);
  });
});

test("new saves follow the current order", () => {
  for (const [id, openers] of Object.entries(OPENED_BEFORE_CATALOG_2)) {
    expect(at(id), id).toBeGreaterThan(0);
    for (const opener of openers) expect(at(opener), opener).toBeGreaterThanOrEqual(0);
  }
  for (const [opener, id] of [["refuse-bad-orders", "one-button"], ["extend-the-fleet", "wind-styles"], ["place-an-order", "sync-the-settlements"]]) {
    const save = parseSave(JSON.stringify(current([opener])))!;
    expect(save.keptOpen).toBeUndefined();
    expect(open(save, id), id).toBe(false);
  }
});

test("work done after the update doesn't earn the older shortcuts", () => {
  const loaded = parseSave(older(["wake-terminal"]))!;
  expect(loaded).toMatchObject({ catalog: CATALOG_VERSION });
  loaded.completions["refuse-bad-orders"] = done();
  expect(open(parseSave(JSON.stringify(loaded))!, "one-button")).toBe(false);
});

test("Wind stays open after Act V with the Arcade untouched, and opens nothing after Act VI early", () => {
  const through5 = idsOf("act1", "act2", "act3", "act4", "act5");
  for (const finished of [through5, [...through5, ...idsOf("act46")]]) {
    const save = parseSave(older(finished))!;
    expect(regionEntry(missions, "act46", save)?.region).toBe("act46");
    for (const region of ["act50", "act6"]) expect(regionEntry(missions, region, save)?.region).toBe(region);
    for (const region of ["act42", "act43", "act45", "act7"]) expect(regionEntry(missions, region, save), region).toBeNull();
  }
  const through6 = parseSave(older([...through5, ...idsOf("act6")]))!;
  for (const region of ["act46", "act42", "act43", "act45", "act7"]) expect(regionEntry(missions, region, through6)?.region).toBe(region);
});

test("damaged migration fields load safely", () => {
  for (const extra of [{ catalog: "two" }, { catalog: -1 }, { catalog: null }, { keptOpen: "one-button" }, { keptOpen: [7, null, "no-such-mission", "wake-terminal"] }]) {
    const save = parseSave(older(["refuse-bad-orders"], extra))!;
    expect(save.keptOpen).toEqual(["one-button"]);
    expect(save.catalog).toBe(CATALOG_VERSION);
  }
  expect(parseSave(JSON.stringify({ ...current([]), keptOpen: ["wake-terminal", 3] }))!.keptOpen).toBeUndefined();
});

test("a learner in Act IX keeps finished acts, carries on from there and sees the new stops as unfinished", () => {
  const act9 = missions.filter(m => m.region === "act9");
  const save = parseSave(older([...idsOf("act1", "act2", "act3", "act41", "act4", "act5", "act50", "act6", "act7", "act8"), act9[0].id]))!;
  expect(campaignContinuation(missions, save, act9[0])).toBe(act9[1]);
  expect(routeProgress(missions, save)).toMatchObject({ stopsDone: 10, current: { region: "act28" } });
  expect(canStartBlindReplay(missions, save, "act5")).toBe(true);
  for (const id of Object.values(ADDED_TO_FINISHED_ACTS).flat()) {
    const mission = missions[at(id!)];
    expect(save.completions[id!]).toMatchObject([{ viaAssessment: true, submits: 0 }]);
    for (const skill of mission.skills) expect(completionEvidence(save.completions[id!][0], mission, skill)).toBeNull();
  }
  for (const region of ["act28", "act53"]) expect(missions.some(m => m.region === region && save.completions[m.id])).toBe(false);
  // The end of the road comes back for the stops that were added earlier.
  const end = parseSave(older([...idsOf("act1", "act2", "act3", "act41", "act4", "act5", "act50", "act6", "act7", "act8", "act9", "act49")]))!;
  for (const m of missions.filter(m => m.region === "act54")) end.completions[m.id] = done();
  expect(campaignContinuation(missions, end, missions.filter(m => m.region === "act54").at(-1)!)?.region).toBe("act28");
});

test("Previous steps back over a lesson that isn't open yet", () => {
  const save = parseSave(older(idsOf("act1", "act2", "act3", "act4", "act5", "act6", "act7", "act8")))!;
  const back = adjacentMission(missions, save, missions.find(m => m.region === "act8")!, -1);
  // Job II itself is open, so its first lesson is the nearest one.
  expect(back).toBe(missions.find(m => m.region === "act53"));
  const kept = parseSave(older(["refuse-bad-orders"]))!;
  delete kept.completions["read-only-gauge"];
  expect(open(kept, "one-button")).toBe(true);
  expect(adjacentMission(missions, kept, missions[at("one-button")], -1)?.id).toBe("read-only-gauge");
});

test("redoing setup keeps the route choice", () => {
  const save = current([]);
  const profile = save.profile!;
  const off = reducer(reducer(save, { type: "set-route", route: "off" }), { type: "change-profile" });
  const again = reducer(parseSave(JSON.stringify(off))!, { type: "start", profile, missionId: "wake-terminal" });
  expect(again.profile?.route).toBe("off");
  expect(again.routeChoice).toBeUndefined();
  expect(reducer(reducer(save, { type: "change-profile" }), { type: "start", profile, missionId: "wake-terminal" }).profile?.route).toBeUndefined();
  expect(parseSave(JSON.stringify({ ...save, routeChoice: "sideways" }))!.routeChoice).toBeUndefined();
});

test("starting with Agentic work goes through all of its regions", () => {
  const save = current([]);
  save.profile!.route = "off";
  const path = missions.filter(m => trackOfRegion(m.region) === "agents");
  path.slice(0, -1).forEach((mission, i) => {
    save.completions[mission.id] = done();
    expect(campaignContinuation(missions, save, mission)).toBe(path[i + 1]);
  });
});
