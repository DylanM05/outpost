import { expect, test } from "vitest";
import { allMissions, missions, reviewMissions } from "../src/content";
import type { Mission, SupportLevel } from "../src/content/parse";
import { trackOfRegion } from "../src/content/regions";
import type { SkillId } from "../src/content/skills";
import { pathProgress, projectPlan } from "../src/game/projects";
import {
  canDemonstrate,
  completionEvidence,
  creditedSkills,
  demonstratesSkill,
  isIndependent,
  skillReport,
  skillSupport,
  SUPPLIED_TASK_SKILLS,
} from "../src/game/rules";
import { emptySave, parseSave, type Completion, type SaveData } from "../src/game/save";

const byId = (id: string) => allMissions.find((m) => m.id === id)!;

let clock = 0;
const done = (extra: Partial<Completion> = {}): Completion => {
  clock += 1;
  return {
    support: "challenge", hintsUsed: 0, submits: 1, viaAssessment: false,
    at: new Date(Date.UTC(2026, 0, 1, 0, clock)).toISOString(), ...extra,
  };
};

function player(support: SupportLevel, completions: Record<string, Completion[]> = {}): SaveData {
  return { ...emptySave(), profile: { experience: "new", background: [], support }, completions };
}

// A small catalog keeps unrelated missions from supplying evidence.
const evidence = (catalog: Mission[], save: SaveData, skill: SkillId) =>
  skillReport(catalog, save).find((s) => s.id === skill)!.evidence;

// A prediction about a skill other than reading code itself.
const predict = missions.find((m) => m.kind === "predict" && !m.assessment && m.skills[0] !== "reading-code")!;
const readingPredict = missions.find((m) => m.kind === "predict" && m.skills.includes("reading-code"))!;
const inspection = missions.find((m) => m.inspection && !m.assessment)!;
const writing = missions.find((m) => m.kind === "code" && !m.inspection && !m.assessment && !m.provided)!;

test("fixtures: one mission of each evidence kind", () => {
  expect(predict).toBeDefined();
  expect(inspection).toBeDefined();
  expect(writing).toBeDefined();
  expect(canDemonstrate(predict, predict.skills[0])).toBe(false);
  expect(canDemonstrate(readingPredict, "reading-code")).toBe(true);
  expect(canDemonstrate(inspection)).toBe(false);
  expect(canDemonstrate(writing)).toBe(true);
});

test("a clean prediction is recognition, not a demonstration", () => {
  const skill = predict.skills[0];
  const save = player("challenge", { [predict.id]: [done()] });
  expect(evidence([predict], save, skill)).toBe("recognized");
  // The RPG clean rule is separate and unchanged.
  expect(isIndependent(done(), predict)).toBe(true);
  expect(demonstratesSkill(done(), predict, skill)).toBe(false);
});

test("an unaided prediction demonstrates Reading code, the skill that is about predicting", () => {
  const at = (c: Completion) => evidence([readingPredict], player("guided", { [readingPredict.id]: [c] }), "reading-code");
  expect(at(done({ support: "guided" }))).toBe("demonstrated");
  expect(at(done({ hintsUsed: 1 }))).toBe("recognized");
  for (const other of readingPredict.skills.filter((s) => s !== "reading-code")) {
    expect(evidence([readingPredict], player("guided", { [readingPredict.id]: [done()] }), other)).toBe("recognized");
  }
});

test("every skill on every track can still be demonstrated somewhere", () => {
  const tracks = new Set(missions.map((m) => trackOfRegion(m.region)));
  for (const track of tracks) {
    const onTrack = missions.filter((m) => trackOfRegion(m.region) === track);
    for (const skill of new Set(onTrack.flatMap((m) => m.skills))) {
      expect(onTrack.some((m) => creditedSkills(m).includes(skill) && canDemonstrate(m, skill)), `${track} ${skill}`).toBe(true);
    }
  }
});

test("an unaided inspection is practice", () => {
  const skill = inspection.skills[0];
  expect(evidence([inspection], player("challenge", { [inspection.id]: [done()] }), skill)).toBe("practiced");
});

test("guided, hinted, or solution-viewed code is practice; an independent solve is a demonstration", () => {
  const skill = writing.skills[0];
  const at = (c: Completion) => evidence([writing], player("guided", { [writing.id]: [c] }), skill);
  expect(at(done({ support: "guided" }))).toBe("practiced");
  expect(at(done({ hintsUsed: 1 }))).toBe("practiced");
  expect(at(done({ solutionViewed: true }))).toBe("practiced");
  expect(at(done({ support: "standard" }))).toBe("demonstrated");
  expect(at(done({ viaAssessment: true }))).toBe("untried");
});

test("the strongest evidence across missions wins, and a passed review still means retained", () => {
  const shared = predict.skills.find((s) => missions.some((m) => m !== predict && canDemonstrate(m, s) && m.skills.includes(s)))!;
  const coder = missions.find((m) => m.kind === "code" && !m.inspection && !m.provided && m.skills.includes(shared))!;
  const catalog = [predict, coder];
  expect(evidence(catalog, player("guided", { [predict.id]: [done()], [coder.id]: [done({ support: "guided" })] }), shared)).toBe("practiced");
  expect(evidence(catalog, player("guided", { [predict.id]: [done()], [coder.id]: [done()] }), shared)).toBe("demonstrated");
  const reviewed = player("guided", { [predict.id]: [done()] });
  reviewed.reviews = { [shared]: { round: 2, step: 2, dueAt: done().at, active: false, missionId: "x", retainedAt: done().at } };
  expect(evidence(catalog, reviewed, shared)).toBe("retained");
});

test("supplied-task overrides name real supplied missions and a subset of their skills", () => {
  for (const [id, skills] of Object.entries(SUPPLIED_TASK_SKILLS)) {
    const mission = byId(id);
    expect(mission, id).toBeDefined();
    expect(mission.provided, id).toBeTruthy();
    expect(skills.length, id).toBeGreaterThan(0);
    for (const skill of skills) expect(mission.skills, id).toContain(skill);
  }
  expect(creditedSkills(writing)).toEqual(writing.skills);
});

test("the SQL stats task in build-your-outpost credits only SQL", () => {
  const outpost = byId("build-your-outpost");
  const save = player("challenge", { [outpost.id]: [done()] });
  expect(evidence([outpost], save, "sql")).toBe("demonstrated");
  expect(evidence([outpost], save, "architecture")).toBe("untried");
  expect(evidence([outpost], save, "api-design")).toBe("untried");
  expect(completionEvidence(done(), outpost, "architecture")).toBeNull();
  expect(demonstratesSkill(done(), outpost, "sql")).toBe(true);
  // It still appears under those skills, so the mission isn't hidden.
  expect(skillReport([outpost], save).find((s) => s.id === "architecture")!.missions).toContain(outpost);
});

test("supplied code doesn't fade support for skills the task doesn't use", () => {
  const outpost = byId("build-your-outpost");
  const save = player("guided", { [outpost.id]: [done()] });
  expect(skillSupport(allMissions, save, "architecture").level).toBe("guided");
  expect(skillSupport(allMissions, save, "sql").level).toBe("standard");
});

test("replaying one mission cleanly fades support only once", () => {
  const save = player("guided", { "restore-power": [done({ support: "guided" }), done(), done()] });
  expect(skillSupport(allMissions, save, "functions")).toMatchObject({
    level: "standard", step: { missionId: "restore-power", reason: "clean" },
  });
});

test("a struggle on a replay still brings help back", () => {
  const save = player("guided", { "restore-power": [done({ support: "guided" }), done({ hintsUsed: 2 })] });
  expect(skillSupport(allMissions, save, "functions").level).toBe("guided");
});

test("clean predictions and inspections never fade support", () => {
  const preds = missions.filter((m) => m.kind === "predict" && m.skills.includes(predict.skills[0]));
  const save = player("guided", Object.fromEntries(preds.map((m) => [m.id, [done()]])));
  expect(skillSupport(allMissions, save, predict.skills[0]).level).toBe("guided");
  const inspected = player("guided", { [inspection.id]: [done()] });
  for (const skill of inspection.skills) expect(skillSupport(allMissions, inspected, skill).level).toBe("guided");
});

test("a struggle on an inspection still brings help back", () => {
  const save = player("challenge", { [inspection.id]: [done({ hintsUsed: 2 })] });
  expect(skillSupport(allMissions, save, inspection.skills[0]).level).toBe("standard");
});

test("practice suggestions point at a mission that can demonstrate the skill", () => {
  const skill = predict.skills[0];
  const save = player("standard", { [predict.id]: [done()] });
  const track = pathProgress([...missions, ...reviewMissions], save, "all");
  expect(track.report.find((s) => s.id === skill)?.evidence).toBe("recognized");
  expect(track.practice).toBeDefined();
  expect(canDemonstrate(track.practice!, skill)).toBe(true);

  // Every project's suggestions skip predictions and inspections when a
  // writing or terminal mission for the skill comes earlier on its track.
  const offRoute = player("standard");
  offRoute.profile!.route = "off";
  for (const region of new Set(missions.filter((m) => m.assessment).map((m) => m.region))) {
    const plan = projectPlan({ missions, reviews: reviewMissions, region, save: offRoute, unlockAll: true })!;
    const track = trackOfRegion(region);
    const earlier = missions.slice(0, missions.indexOf(plan.project)).filter((m) => trackOfRegion(m.region) === track && !m.assessment);
    for (const s of plan.skills) {
      const able = earlier.some((m) => canDemonstrate(m, s.id) && creditedSkills(m).includes(s.id));
      if (s.practice && able) expect(canDemonstrate(s.practice, s.id), `${region} ${s.id}`).toBe(true);
    }
  }
});

test("historical saves load unchanged and are re-read with the new ladder", () => {
  const raw = JSON.stringify({ ...emptySave(), completions: { [predict.id]: [done()], [writing.id]: [done({ support: "standard" })] } });
  const loaded = parseSave(raw)!;
  expect(loaded.completions[predict.id]).toHaveLength(1);
  expect(evidence([predict], loaded, predict.skills[0])).toBe("recognized");
  expect(evidence([writing], loaded, writing.skills[0])).toBe("demonstrated");
});
