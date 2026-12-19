import { expect, test } from "vitest";
import { missions, reviewMissions } from "../src/content";
import { REGIONS, trackOfRegion } from "../src/content/regions";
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

test("the open field shows its last checkpoint without skipping earlier project work", () => {
  const field = missions.filter(m => m.region === "act49");
  const save = emptySave();
  const plan = projectPlan({ ...catalog, region: "act49", save });
  expect(plan?.project).toBe(field.at(-1));
  expect(plan?.project.assessment).toBe(false);
  expect(plan?.unlocked).toBe(false);
});
