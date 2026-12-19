import { campaignContinuation, isUnlocked } from "../src/game/rules";
import { missions } from "../src/content";
import { emptySave, reducer, parseSave, type Completion, type SaveData } from "../src/game/save";
import { adjacentMission, followsRoute, routeNext, routeProgress } from "../src/game/route";
import { expect, test } from "vitest";
import { REGIONS } from "../src/content/regions";
import { INSERTED_CHECKPOINTS, JOB_READY_ROUTE, isOnRoute } from "../src/content/route";

const completion = (): Completion[] => [{ support: "standard", hintsUsed: 0, submits: 1, at: "2026-01-01T00:00:00Z", viaAssessment: false }];

function player(experience: "new" | "experienced", completed: string[] = []): SaveData {
  return {
    ...emptySave(),
    profile: { experience, background: [], support: "standard" },
    completions: Object.fromEntries(completed.map((id) => [id, completion()])),
  };
}

const throughWorkshop = missions.filter((m) => ["act1", "act2", "act3", "act41", "act4", "act5"].includes(m.region)).map((m) => m.id);
const throughWeatherPost = [...throughWorkshop, ...missions.filter((m) => m.region === "act50").map((m) => m.id)];

test("every route stop is a real region, in play order", () => {
  const order = JOB_READY_ROUTE.map((s) => REGIONS.findIndex((r) => r.id === s.region));
  expect(order.every((i) => i >= 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
});
test("the road covers every main Python region from Act I to Act IX and ends at the open field", () => {
  const main = REGIONS.slice(0, REGIONS.findIndex((r) => r.id === "act9") + 1)
    .filter((r) => r.track === "python" && !r.sideProject).map((r) => r.id);
  for (const id of main) expect(isOnRoute(id)).toBe(true);
  expect(JOB_READY_ROUTE.at(-1)!.region).toBe("act49");
  expect(isOnRoute("act41")).toBe(true);
  expect(isOnRoute("act44")).toBe(false);
  expect(isOnRoute("act10")).toBe(false);
});
test("every stop explains itself in one line", () => {
  for (const s of JOB_READY_ROUTE) expect(s.why.length).toBeGreaterThan(10);
});

test.each(JOB_READY_ROUTE)("$region closes with an independent mission and an explanation", ({ region }) => {
  const last = missions.filter(m => m.region === region).at(-1);
  expect(last?.assessment).toBe(true);
  expect(last?.explain?.question).toBeTruthy();
});

test("a new player's next route mission is the first mission of Kestrel Ridge", () => {
  expect(routeProgress(missions, player("new")).next).toBe(missions.find((m) => m.region === "act1"));
});
test("a new player can finish every route mission in order without a side trip", () => {
  const save = player("new");
  const road = JOB_READY_ROUTE.flatMap(stop => missions.filter(m => m.region === stop.region));
  for (const mission of road) {
    expect(routeProgress(missions, save).next?.id).toBe(mission.id);
    save.completions[mission.id] = completion();
  }
  expect(routeProgress(missions, save)).toMatchObject({
    finished: true, next: null, missionsDone: road.length, stopsDone: JOB_READY_ROUTE.length,
  });
});
test("after the workshop the road skips the Arcade and Wind and goes to the weather post", () => {
  const p = routeProgress(missions, player("new", throughWorkshop));
  expect(p.next?.region).toBe("act50");
  expect(p.stopsDone).toBe(6);
});
test("after the weather post the road goes to the deep survey", () => {
  const p = routeProgress(missions, player("new", throughWeatherPost));
  expect(p.next?.region).toBe("act6");
  expect(p.stopsDone).toBe(7);
});
test("the route finishes only after the release is shipped", () => {
  const road = missions.filter((m) => isOnRoute(m.region));
  const beforeShip = road.filter((m) => m.id !== "ship-it").map((m) => m.id);
  const almost = routeProgress(missions, player("new", beforeShip));
  expect(almost.finished).toBe(false);
  expect(almost.next?.id).toBe("ship-it");
  expect(missions.filter((m) => m.region === "act49").map((m) => m.id).slice(-2)).toEqual(["review-a-teammates-change", "ship-it"]);
  expect(routeProgress(missions, player("new", road.map((m) => m.id))).finished).toBe(true);
});
test("side-trip missions don't count toward the route", () => {
  const arcade = missions.filter((m) => m.region === "act44").map((m) => m.id);
  expect(routeProgress(missions, player("new", arcade)).missionsDone).toBe(0);
});
test("Continue inside an unfinished side trip stays in the side trip", () => {
  const arcade = missions.filter((m) => m.region === "act44");
  expect(routeNext(missions, player("new", throughWorkshop), arcade[0])?.region).toBe("act44");
});
test("advanced Linux and Git side trips don't count toward the route", () => {
  const tools = missions.filter((m) => ["act51", "act52"].includes(m.region)).map((m) => m.id);
  expect(tools.length).toBeGreaterThan(20);
  expect(routeProgress(missions, player("new", tools)).missionsDone).toBe(0);
});
test("Continue finishes a tools side trip before returning to the road", () => {
  const tools = missions.filter((m) => m.region === "act51");
  expect(routeNext(missions, player("new", throughWorkshop), tools[0])?.region).toBe("act51");
  const done = player("new", [...throughWorkshop, ...tools.map((m) => m.id)]);
  expect(campaignContinuation(missions, done, tools.at(-1)!)?.region).toBe("act50");
});
test("experienced players get the same honest progress and nothing locks", () => {
  const p = routeProgress(missions, player("experienced"));
  expect(p.stopsDone).toBe(0);
  expect(p.next?.region).toBe("act1");
});

test("finishing the workshop continues to the weather post on the route", () => {
  const last = missions.filter((m) => m.region === "act5").at(-1)!;
  expect(campaignContinuation(missions, player("new", throughWorkshop), last)?.region).toBe("act50");
});
test("with the route off, Continue is unchanged", () => {
  const save = { ...player("new", throughWorkshop), profile: { ...player("new").profile!, route: "off" as const } };
  const last = missions.filter((m) => m.region === "act5").at(-1)!;
  expect(campaignContinuation(missions, save, last)?.region).toBe("act44");
});
test("a save without a route field loads and follows the route", () => {
  const save = parseSave(JSON.stringify(player("new")))!;
  expect(followsRoute(save.profile)).toBe(true);
});
test("set-route off persists", () => {
  const save = reducer(player("new"), { type: "set-route", route: "off" });
  expect(parseSave(JSON.stringify(save))!.profile?.route).toBe("off");
  expect(followsRoute(save.profile)).toBe(false);
  expect(parseSave(JSON.stringify({ ...save, profile: { ...save.profile, route: "invalid" } }))!.profile?.route).toBeUndefined();
});

test("a finished route falls back to other tracks after Python", () => {
  const python = missions.filter(m => REGIONS.some(r => r.track === "python" && r.id === m.region));
  const save = player("new", python.map(m => m.id));
  expect(routeProgress(missions, save)).toMatchObject({ current: null, next: null, finished: true });
  expect(campaignContinuation(missions, save, python.at(-1)!)).toBe(missions[python.length]);
});

test("finishing a side trip returns to the first unfinished route stop", () => {
  const arcade = missions.filter(m => m.region === "act44");
  const save = player("new", [...throughWeatherPost, ...arcade.map(m => m.id)]);
  expect(campaignContinuation(missions, save, arcade.at(-1)!)?.region).toBe("act6");
});

test("a completed language side trip points to the route unless track order is selected", () => {
  const ts = missions.filter(m => m.region === "act31");
  const save = player("new", ts.map(m => m.id));
  expect(campaignContinuation(missions, save, ts.at(-1)!)).toBe(missions[0]);
  expect(campaignContinuation(missions, reducer(save, { type: "set-route", route: "off" }), ts.at(-1)!)?.region).toBe("act32");
});

test("skipping ahead keeps earlier route gaps visible and leaves track order available", () => {
  const survey = missions.filter(m => m.region === "act6");
  const save = player("experienced", [survey[0].id]);
  expect(routeProgress(missions, save).missionsDone).toBe(1);
  expect(campaignContinuation(missions, save, survey[0])).toBe(missions[0]);
  expect(campaignContinuation(missions, reducer(save, { type: "set-route", route: "off" }), survey[0])).toBe(survey[1]);
});

test.each(Object.entries(INSERTED_CHECKPOINTS))("%s preserves earlier passes and drafts across inserted practice", (id, checkpoints) => {
  const index = missions.findIndex(m => m.id === id);
  const first = index - checkpoints!.length;
  expect(missions.slice(first, index).map(m => m.id)).toEqual(checkpoints);
  expect(missions[index].assessment).toBe(true);
  const save = player("new", [missions[first - 1].id]);
  expect(isUnlocked(missions, save, index)).toBe(false);
  save.drafts[id] = "unfinished work";
  const resumed = parseSave(JSON.stringify(save))!;
  expect(isUnlocked(missions, resumed, index)).toBe(true);
  expect(resumed.drafts[id]).toBe("unfinished work");
  expect(resumed.completions[missions[first].id]).toBeUndefined();

  save.completions[id] = completion();
  const passed = parseSave(JSON.stringify(save))!;
  for (const checkpoint of checkpoints!) {
    expect(passed.completions[checkpoint]).toMatchObject([{ viaAssessment: true, submits: 0 }]);
  }
  expect(parseSave(JSON.stringify(passed))!.completions).toEqual(passed.completions);
});

test("the briefing pager follows the road in both directions, respects locks and allows track order", () => {
  const lab = missions.filter(m => m.region === "act41").at(-1)!;
  const git = missions.find(m => m.region === "act4")!;
  const linux = missions.filter(m => m.region === "act3").at(-1)!;
  const tools = missions.filter(m => m.region === "act51");
  expect(adjacentMission(missions, player("new"), lab, 1)).toBeNull();
  const save = player("new", [linux.id, lab.id]);
  expect(adjacentMission(missions, save, lab, 1)).toBe(git);
  expect(adjacentMission(missions, save, git, -1)).toBe(lab);
  const off = reducer(save, { type: "set-route", route: "off" });
  expect(adjacentMission(missions, off, lab, 1)).toBe(tools[0]);
  expect(adjacentMission(missions, player("experienced"), tools[0], 1)).toBe(tools[1]);
});
