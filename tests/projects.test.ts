import { expect, test } from "vitest";
import { missions, reviewMissions } from "../src/content";
import { REGIONS, trackOfRegion } from "../src/content/regions";
import { isOnRoute } from "../src/content/route";
import { pathProgress, projectPlan } from "../src/game/projects";
import { isUnlocked } from "../src/game/rules";
import { emptySave, reducer } from "../src/game/save";

const catalog = { missions, reviews: reviewMissions };

// Field work is self-assessed, so it has no project.
test.each(REGIONS.filter(region => region.id !== "act58"))("project routes respect the locks and track of $name", (region) => {
  const save = emptySave();
  const plan = projectPlan({ ...catalog, region: region.id, save });
  if (!plan) throw new Error("Missing project");
  expect(plan.project.region).toBe(region.id);
  expect(plan.skills.length).toBeGreaterThan(0);
  expect(plan.unlocked).toBe(false);
  expect(plan.next).toBeDefined();
  expect(plan.proven).toBe(0);
  for (const m of [plan.next, ...plan.skills.map((s) => s.practice)]) {
    if (!m) continue;
    expect(trackOfRegion(m.region)).toBe(region.track);
    expect(isUnlocked(missions, save, missions.indexOf(m))).toBe(true);
  }
});

test("an assessment skip opens projects without inventing independent practice", () => {
  const region = "act1";
  const project = missions.find((m) => m.region === region && m.assessment)!;
  const save = reducer(emptySave(), {
    type: "submitted", missionId: project.id, support: "challenge", passed: true,
    alsoRestores: missions.filter((m) => m.region === region && !m.assessment).map((m) => m.id),
    solutionViewed: true,
  });
  const plan = projectPlan({ ...catalog, region, save });
  expect(plan?.completed).toBe(true);
  expect(plan?.unlocked).toBe(true);
  expect(plan?.proven).toBe(0);
  expect(plan?.remaining).toBe(0);
});

test("shared skills require evidence in the selected path and suggest unlocked practice", () => {
  const catalog = [...missions, ...reviewMissions];
  const save = reducer(emptySave(), {
    type: "submitted", missionId: "js-coercion-trace", passed: true, support: "standard", alsoRestores: [],
  });
  const js = pathProgress(catalog, save, "javascript");
  const sql = pathProgress(catalog, save, "sql");
  // An unaided prediction demonstrates Reading code, the skill about predicting.
  expect(js.report.find((s) => s.id === "reading-code")?.evidence).toBe("demonstrated");
  expect(sql.report.find((s) => s.id === "reading-code")?.evidence).toBe("untried");
  const jsMissions = missions.filter((m) => trackOfRegion(m.region) === "javascript");
  expect(js.projectsLeft).toBe(jsMissions.filter((m) => m.assessment).length);
  expect(js.repairsLeft).toBe(jsMissions.length - 1);
  const guided = reducer(emptySave(), {
    type: "submitted", missionId: "wake-terminal", passed: true, support: "guided", alsoRestores: [],
  });
  expect(pathProgress(catalog, guided, "python").practice?.id).toBe("read-before-you-run");
});

test("the open field's project is the release, and its plan counts only the road behind it", () => {
  const plan = projectPlan({ ...catalog, region: "act49", save: emptySave() });
  expect(plan?.project.id).toBe("ship-it");
  expect(plan?.project.assessment).toBe(true);
  expect(plan?.unlocked).toBe(false);
  const done = (ids: string[]) => {
    const save = emptySave();
    for (const id of ids) save.completions[id] = [{ support: "standard", hintsUsed: 0, submits: 1, at: "2026-01-01T00:00:00Z", viaAssessment: false }];
    return save;
  };
  const road = missions.filter(m => isOnRoute(m.region) && m.id !== "ship-it" && m.id !== "review-a-teammates-change").map(m => m.id);
  const nearly = projectPlan({ ...catalog, region: "act49", save: done(road) });
  expect(nearly?.remaining).toBe(1);
  expect(nearly?.next?.id).toBe("review-a-teammates-change");
});

const newPlayer = (route?: "job-ready" | "off", done: string[] = []) => {
  const save = emptySave();
  save.profile = { experience: "new", background: [], support: "standard", ...(route && { route }) };
  for (const id of done) save.completions[id] = [{ support: "standard", hintsUsed: 0, submits: 1, at: "2026-01-01T00:00:00Z", viaAssessment: false }];
  return save;
};
const before = (region: string) => {
  const index = missions.findIndex((m) => m.region === region && m.assessment);
  const track = trackOfRegion(region);
  return missions.slice(0, index).filter((m) => trackOfRegion(m.region) === track);
};

test.each(REGIONS.filter((r) => isOnRoute(r.id)))("following the route, $name's plan leaves side trips out", (region) => {
  for (const route of [undefined, "job-ready"] as const) {
    const road = before(region.id).filter((m) => isOnRoute(m.region));
    const plan = projectPlan({ ...catalog, region: region.id, save: newPlayer(route) });
    expect(plan?.remaining).toBe(road.length);
    for (const m of [plan?.next, ...plan!.skills.map((s) => s.practice)]) {
      if (m) expect(isOnRoute(m.region)).toBe(true);
    }
    const ready = projectPlan({ ...catalog, region: region.id, save: newPlayer(route, road.map((m) => m.id)) });
    expect(ready?.remaining).toBe(0);
    expect(ready?.next).toBeUndefined();
    expect(ready?.unlocked).toBe(true);
  }
});

test("side trips stay on a main road plan when the route is off", () => {
  const all = before("act4");
  expect(all.some((m) => m.region === "act51")).toBe(true);
  const road = all.filter((m) => isOnRoute(m.region)).map((m) => m.id);
  const plan = projectPlan({ ...catalog, region: "act4", save: newPlayer("off", road) });
  expect(plan?.remaining).toBe(all.length - road.length);
  expect(plan?.next?.region).toBe("act51");
});

test("a side trip's own plan still counts everything before it on the track", () => {
  const all = before("act51");
  const plan = projectPlan({ ...catalog, region: "act51", save: newPlayer("job-ready") });
  expect(plan?.remaining).toBe(all.length);
  const rest = all.filter((m) => !isOnRoute(m.region)).map((m) => m.id);
  const trip = projectPlan({ ...catalog, region: "act51", save: newPlayer("job-ready", all.filter((m) => isOnRoute(m.region)).map((m) => m.id)) });
  expect(trip?.remaining).toBe(rest.length);
});

test("skill evidence from side trips still counts on a main road plan", () => {
  const trip = missions.find((m) => m.region === "act51" && !m.assessment)!;
  const save = reducer(newPlayer("job-ready"), {
    type: "submitted", missionId: trip.id, passed: true, support: "standard", alsoRestores: [],
  });
  const plan = projectPlan({ ...catalog, region: "act4", save })!;
  const shared = plan.skills.filter((s) => trip.skills.includes(s.id));
  for (const skill of shared) expect(skill.evidence).toBe("demonstrated");
});

test("the finale counts side trips again when the route is off", () => {
  const all = before("act49");
  expect(projectPlan({ ...catalog, region: "act49", save: newPlayer("off") })?.remaining).toBe(all.length);
});
