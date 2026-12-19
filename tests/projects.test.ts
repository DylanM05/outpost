import { expect, test } from "vitest";
import { missions, reviewMissions } from "../src/content";
import { REGIONS, trackOfRegion } from "../src/content/regions";
import { isOnRoute } from "../src/content/route";
import { pathProgress, projectPlan } from "../src/game/projects";
import { isUnlocked } from "../src/game/rules";
import { emptySave, reducer } from "../src/game/save";

const catalog = { missions, reviews: reviewMissions };

test.each(REGIONS)("project routes respect the locks and track of $name", (region) => {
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
