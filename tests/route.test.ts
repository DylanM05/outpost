import { missions } from "../src/content";
import { emptySave, type Completion, type SaveData } from "../src/game/save";
import { routeNext, routeProgress } from "../src/game/route";
import { expect, test } from "vitest";
import { REGIONS } from "../src/content/regions";
import { JOB_READY_ROUTE, isOnRoute } from "../src/content/route";

const done = (): Completion[] => [{ support: "standard", hintsUsed: 0, submits: 1, at: "2026-01-01T00:00:00Z", viaAssessment: false }];

function player(experience: "new" | "experienced", completed: string[] = []): SaveData {
  return {
    ...emptySave(),
    profile: { experience, background: [], support: "standard" },
    completions: Object.fromEntries(completed.map((id) => [id, done()])),
  };
}

test.todo("every route stop is a real region, in play order", () => {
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

test("a new player's next route mission is the first mission of Kestrel Ridge", () => {
  expect(routeProgress(missions, player("new")).next).toBe(missions.find((m) => m.region === "act1"));
});
test("after the workshop the road skips the Arcade and Wind and goes to the deep survey", () => {
  const done = missions.filter((m) => ["act1","act2","act3","act41","act4","act5"].includes(m.region)).map((m) => m.id);
  const p = routeProgress(missions, player("new", done));
  expect(p.next?.region).toBe("act6");
  expect(p.stopsDone).toBe(6);
});
test("side-trip missions don't count toward the route", () => {
  const arcade = missions.filter((m) => m.region === "act44").map((m) => m.id);
  expect(routeProgress(missions, player("new", arcade)).missionsDone).toBe(0);
});
test("Continue inside an unfinished side trip stays in the side trip", () => {
  const done = missions.filter((m) => ["act1","act2","act3","act41","act4","act5"].includes(m.region)).map((m) => m.id);
  const arcade = missions.filter((m) => m.region === "act44");
  expect(routeNext(missions, player("new", done), arcade[0])?.region).toBe("act44");
});
test("experienced players get the same honest progress and nothing locks", () => {
  const p = routeProgress(missions, player("experienced"));
  expect(p.stopsDone).toBe(0);
  expect(p.next?.region).toBe("act1");
});
