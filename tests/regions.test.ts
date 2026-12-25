import { expect, test } from "vitest";
import { missions, regionOf, reviewMissions } from "../src/content";
import { REGIONS, regionsInTrack, trackOfRegion } from "../src/content/regions";
import { campaignContinuation, isUnlocked, nextMission, regionEntry, resumeTrack, trackEntry } from "../src/game/rules";
import { emptySave, parseSave, reducer, type Completion, type SaveData } from "../src/game/save";

const [ridge, survey] = REGIONS.map((r) => r.id);
const done = (): Completion[] => [{ support: "standard", hintsUsed: 0, submits: 1, at: "2026-01-01T00:00:00Z", viaAssessment: false }];

function player(experience: "new" | "experienced", completed: string[] = []): SaveData {
  return {
    ...emptySave(),
    profile: { experience, background: [], support: "standard" },
    completions: Object.fromEntries(completed.map((id) => [id, done()])),
  };
}

test("the survey office opens for beginners once Kestrel Ridge's final mission is done", () => {
  const firstSurvey = missions.find((m) => m.region === survey)!;
  const ridgeMissions = missions.filter((m) => m.region === ridge);

  expect(regionEntry(missions, survey, player("new"))).toBeNull();
  expect(regionEntry(missions, survey, player("new", ridgeMissions.slice(0, -1).map((m) => m.id)))).toBeNull();
  expect(regionEntry(missions, survey, player("new", ridgeMissions.map((m) => m.id)))).toBe(firstSurvey);
});

test("inserted test missions never lock a restored mission", () => {
  const inserted = new Set(["prove-the-interlock", "prove-the-panel-count", "prove-the-snow-line", "prove-the-loading-order", "prove-the-duplicate-check", "prove-quiet-hours",
    "agree-before-you-code", "test-the-offered-fix"]);
  expect(new Set(missions.filter(m => m.setup.trim() === "python-tests").map(m => m.id))).toEqual(inserted);
  const previous = missions.filter(m => !inserted.has(m.id));
  const oldSave = player("new", previous.map(m => m.id));
  missions.forEach((m, i) => {
    if (oldSave.completions[m.id]) expect(isUnlocked(missions, oldSave, i)).toBe(true);
    if (inserted.has(m.id)) expect(isUnlocked(missions, oldSave, i)).toBe(true);
  });
});

test("inserted test missions preserve access to existing drafts without skipping new work", () => {
  for (const testMission of missions.filter(m => m.setup.trim() === "python-tests")) {
    const index = missions.indexOf(testMission);
    const next = missions[index + 1];
    const previous = missions.filter(m => m.setup.trim() !== "python-tests");
    const save = player("new", previous.slice(0, previous.indexOf(next)).map(m => m.id));
    expect(isUnlocked(previous, save, previous.indexOf(next))).toBe(true);
    expect(isUnlocked(missions, save, index + 1)).toBe(false);

    save.drafts[next.id] = "work in progress";
    const track = trackOfRegion(next.region);
    save.lastMissionByTrack = { [track]: next.id };
    const loaded = parseSave(JSON.stringify(save))!;
    expect(isUnlocked(missions, loaded, index + 1), next.id).toBe(true);
    expect(resumeTrack(missions, track, loaded)).toBe(next);
    expect(loaded.drafts[next.id]).toBe("work in progress");
    expect(loaded.completions[testMission.id]).toBeUndefined();
  }
});

test("experienced players can open every region from the start", () => {
  expect(regionEntry(missions, survey, player("experienced"))?.region).toBe(survey);
});

test("a region's entry is its first unfinished mission", () => {
  const ridgeMissions = missions.filter((m) => m.region === ridge);
  expect(regionEntry(missions, ridge, player("new", [ridgeMissions[0].id]))).toBe(ridgeMissions[1]);
});

test("passing Kestrel Ridge's final mission doesn't restore the survey office", () => {
  const assessment = missions.find((m) => m.assessment && m.region === ridge)!;
  const alsoRestores = missions.filter((m) => m !== assessment && m.region === assessment.region).map((m) => m.id);
  const save = reducer(player("experienced"), {
    type: "submitted",
    missionId: assessment.id,
    passed: true,
    support: "challenge",
    alsoRestores,
  });
  const surveyMissions = missions.filter((m) => m.region === survey);
  expect(surveyMissions.some((m) => save.completions[m.id])).toBe(false);
  expect(isUnlocked(missions, { ...save, profile: { ...save.profile!, experience: "new" } }, missions.indexOf(surveyMissions[0]))).toBe(true);
});

test("Python, JavaScript, TypeScript, and SQL tracks all start unlocked from day one for beginners", () => {
  const beginner = player("new");
  const jsFirstRegion = regionsInTrack("javascript")[0];
  const jsFirstMission = missions.find((m) => m.region === jsFirstRegion.id)!;
  const tsFirstRegion = regionsInTrack("typescript")[0];
  const tsFirstMission = missions.find((m) => m.region === tsFirstRegion.id)!;
  const sqlFirstRegion = regionsInTrack("sql")[0];
  const sqlFirstMission = missions.find((m) => m.region === sqlFirstRegion.id)!;

  expect(regionEntry(missions, ridge, beginner)?.region).toBe(ridge);
  expect(regionEntry(missions, jsFirstRegion.id, beginner)).toBe(jsFirstMission);
  expect(trackEntry(missions, "javascript", beginner)).toBe(jsFirstMission);
  expect(regionEntry(missions, tsFirstRegion.id, beginner)).toBe(tsFirstMission);
  expect(trackEntry(missions, "typescript", beginner)).toBe(tsFirstMission);
  expect(regionEntry(missions, sqlFirstRegion.id, beginner)).toBe(sqlFirstMission);
  expect(trackEntry(missions, "sql", beginner)).toBe(sqlFirstMission);
  // Second mission within each track still requires completing the first mission in that track.
  expect(isUnlocked(missions, beginner, missions.indexOf(jsFirstMission) + 1)).toBe(false);
  expect(isUnlocked(missions, beginner, missions.indexOf(tsFirstMission) + 1)).toBe(false);
  expect(isUnlocked(missions, beginner, missions.indexOf(sqlFirstMission) + 1)).toBe(false);
});

test("nextMission stays within the current track instead of jumping across languages", () => {
  const pythonRegions = regionsInTrack("python");
  const pythonMissions = missions.filter((m) => pythonRegions.some((r) => r.id === m.region));
  const allPythonDone = player("new", pythonMissions.map((m) => m.id));
  const lastPythonIdx = missions.indexOf(pythonMissions.at(-1)!);
  expect(nextMission(missions, allPythonDone, lastPythonIdx)).toBeNull();
});

test.each(["javascript", "typescript", "sql"] as const)("maintenance returns to unfinished %s work", (track) => {
  const first = trackEntry(missions, track, player("new"))!;
  const review = reviewMissions.find((m) => trackOfRegion(regionOf(m)) === track)!;
  const save = player("new", [first.id, review.prerequisite!]);
  expect(campaignContinuation(missions, save, review)).toBe(trackEntry(missions, track, save));
});

test("a complete track offers another path until the entire campaign is done", () => {
  const ts = missions.filter((m) => trackOfRegion(m.region) === "typescript");
  const last = ts.at(-1)!;
  expect(campaignContinuation(missions, player("new", ts.map((m) => m.id)), last)).toBe(missions[0]);
  expect(campaignContinuation(missions, player("new", missions.map((m) => m.id)), last)).toBeNull();
});

test("path positions survive backups and respect a change in experience", () => {
  const later = missions.find((m) => m.region === survey)!;
  const sql = trackEntry(missions, "sql", player("new"))!;
  const saved = reducer(player("experienced"), { type: "remember-mission", track: "python", missionId: later.id });
  const restored = parseSave(JSON.stringify({ ...saved, currentMission: sql.id }))!;
  expect(resumeTrack(missions, "python", restored)).toBe(later);
  expect(resumeTrack(missions, "sql", restored)).toBe(sql);
  expect(resumeTrack(missions, "python", { ...restored, profile: player("new").profile })).toBe(missions[0]);
  expect(resumeTrack(missions, "python", { ...restored, lastMissionByTrack: { python: sql.id } })).toBe(missions[0]);
  expect(reducer(restored, { type: "start", profile: restored.profile!, missionId: later.id }).currentMission).toBe(later.id);
  expect(parseSave(JSON.stringify({ ...saved, lastMissionByTrack: { python: 1 } }))).toBeNull();
});

// These track-order assertions cover Continue with the job-ready route switched off.
function offRoute(save: SaveData) {
  return reducer(save, { type: "set-route", route: "off" });
}

test("the dispatch station follows the original TypeScript project without changing earlier progress", () => {
  const first = missions.filter(m => m.region === "act31");
  const second = missions.filter(m => m.region === "act32");
  const before = player("new", first.slice(0, -1).map(m => m.id));
  expect(regionEntry(missions, "act32", before)).toBeNull();
  const returning = player("new", first.map(m => m.id));
  expect(campaignContinuation(missions, offRoute(returning), first.at(-1)!)).toBe(second[0]);
  expect(trackEntry(missions, "typescript", returning)).toBe(second[0]);
  expect(second).toHaveLength(12);
  expect(second.at(-1)?.assessment).toBe(true);
  expect(second.at(-1)?.skills).toEqual(["ts-shapes", "ts-async", "ts-transitions"]);
});

test("the freight yard opens after the dispatch console for returning players", () => {
  const prior = missions.filter(m => ["act31", "act32"].includes(m.region));
  const yard = missions.filter(m => m.region === "act33");
  expect(regionEntry(missions, "act33", player("new", prior.slice(0, -1).map(m => m.id)))).toBeNull();
  const returning = player("new", prior.map(m => m.id));
  expect(campaignContinuation(missions, offRoute(returning), prior.at(-1)!)).toBe(yard[0]);
  expect(trackEntry(missions, "typescript", returning)).toBe(yard[0]);
  expect(yard).toHaveLength(12);
  expect(yard.at(-1)?.assessment).toBe(true);
});

test("the records office opens after the SQL III warehouse for returning players", () => {
  const prior = missions.filter(m => ["act28", "act29", "act30"].includes(m.region));
  const office = missions.filter(m => m.region === "act34");
  expect(regionEntry(missions, "act34", player("new", prior.slice(0, -1).map(m => m.id)))).toBeNull();
  const returning = player("new", prior.map(m => m.id));
  expect(campaignContinuation(missions, offRoute(returning), prior.at(-1)!)).toBe(office[0]);
  expect(trackEntry(missions, "sql", returning)).toBe(office[0]);
  expect(office).toHaveLength(10);
  expect(office.at(-1)?.id).toBe("sql-fuel-bill");
});

test("the chart room opens after the JS III runtime for returning players", () => {
  const prior = missions.filter(m => ["act25", "act26", "act27"].includes(m.region));
  const room = missions.filter(m => m.region === "act35");
  expect(regionEntry(missions, "act35", player("new", prior.slice(0, -1).map(m => m.id)))).toBeNull();
  const returning = player("new", prior.map(m => m.id));
  expect(campaignContinuation(missions, offRoute(returning), prior.at(-1)!)).toBe(room[0]);
  expect(trackEntry(missions, "javascript", returning)).toBe(room[0]);
  expect(room).toHaveLength(8);
  expect(room.at(-1)?.id).toBe("js-route-plotter");
});

test.each(["go", "c"] as const)("%s starts independently and preserves its support and position through a backup", track => {
  const first = trackEntry(missions, track, player("new"))!;
  expect(first.language).toBe(track);
  const next = missions[missions.indexOf(first) + 1];
  expect(isUnlocked(missions, player("new"), missions.indexOf(next))).toBe(false);
  const save = player("new", [first.id]);
  const restored = parseSave(JSON.stringify({
    ...save,
    profile: { ...save.profile, trackSupport: { [track]: "guided" } },
    lastMissionByTrack: { [track]: next.id },
  }))!;
  expect(restored.profile?.trackSupport?.[track]).toBe("guided");
  expect(resumeTrack(missions, track, restored)).toBe(next);
});

test("the first Go project opens Signal works without requiring another path", () => {
  const lift = missions.filter(m => m.region === "act36");
  const radio = missions.filter(m => m.region === "act37");
  const before = player("new", lift.slice(0, -1).map(m => m.id));
  expect(regionEntry(missions, "act37", before)).toBeNull();
  const after = player("new", lift.map(m => m.id));
  expect(campaignContinuation(missions, offRoute(after), lift.at(-1)!)).toBe(radio[0]);
  expect(trackEntry(missions, "go", after)).toBe(radio[0]);
  expect(radio.at(-1)?.assessment).toBe(true);
});

test("finishing the switchyard opens the recorder without other tracks", () => {
  const yard = missions.filter(m => m.region === "act38");
  const recorder = missions.filter(m => m.region === "act39");
  const before = player("new", yard.slice(0, -1).map(m => m.id));
  expect(regionEntry(missions, "act39", before)).toBeNull();
  const after = player("new", yard.map(m => m.id));
  expect(campaignContinuation(missions, offRoute(after), yard.at(-1)!)).toBe(recorder[0]);
  expect(trackEntry(missions, "c", after)).toBe(recorder[0]);
  expect(recorder.at(-1)?.assessment).toBe(true);
});

test("the logbook opens alongside Git and keeps its own lesson order", () => {
  const relay = missions.filter(m => m.region === "act3");
  const lab = missions.filter(m => m.region === "act41");
  const before = player("new", relay.slice(0, -1).map(m => m.id));
  const after = player("new", relay.map(m => m.id));
  for (const id of ["act41", "act51", "act4"]) {
    expect(regionEntry(missions, id, before)).toBeNull();
    expect(regionEntry(missions, id, after)?.region).toBe(id);
  }
  expect(campaignContinuation(missions, offRoute(after), relay.at(-1)!)).toBe(lab[0]);
  expect(isUnlocked(missions, after, missions.indexOf(lab[1]))).toBe(false);
  expect(isUnlocked(missions, after, missions.indexOf(lab.at(-1)!))).toBe(false);
});

test("the collaboration desk opens with the workshop after Git", () => {
  const archive = missions.filter(m => m.region === "act4");
  const before = player("new", archive.slice(0, -1).map(m => m.id));
  const after = player("new", archive.map(m => m.id));
  for (const id of ["act52", "act5"]) {
    expect(regionEntry(missions, id, before)).toBeNull();
    expect(regionEntry(missions, id, after)?.region).toBe(id);
  }
});

test("the maze, press, dispatch desk and exchange share the deep survey prerequisite", () => {
  const prior = missions.filter(m => m.region === "act6");
  const before = player("new", prior.slice(0, -1).map(m => m.id));
  const after = player("new", prior.map(m => m.id));
  for (const id of ["act46", "act42", "act43", "act45", "act7"]) {
    expect(regionEntry(missions, id, before)).toBeNull();
    expect(regionEntry(missions, id, after)?.region).toBe(id);
  }
});

test("the workshop side projects leave the deep survey open after the workshop", () => {
  const workshop = missions.filter(m => m.region === "act5");
  const before = player("new", workshop.slice(0, -1).map(m => m.id));
  const after = player("new", workshop.map(m => m.id));
  for (const id of ["act44", "act50", "act6"]) {
    expect(regionEntry(missions, id, before)).toBeNull();
    expect(regionEntry(missions, id, after)?.region).toBe(id);
  }
});

test("the Go field guide unlocks after the coastal client and ends in a playable assessment", () => {
  const client = missions.filter(m => m.region === "act47");
  const guide = missions.filter(m => m.region === "act48");
  const before = player("new", client.slice(0, -1).map(m => m.id));
  const after = player("new", client.map(m => m.id));
  expect(regionEntry(missions, "act48", before)).toBeNull();
  expect(campaignContinuation(missions, offRoute(after), client.at(-1)!)).toBe(guide[0]);
  expect(guide.at(-1)).toMatchObject({ assessment: true, scene: "shore" });
});

test("adding the open field never re-locks Act X for a player who finished Act IX", () => {
  const through9 = missions.slice(0, missions.findLastIndex((m) => m.region === "act9") + 1).map((m) => m.id);
  const firstX = missions.findIndex((m) => m.region === "act10");
  expect(isUnlocked(missions, player("new", through9), firstX)).toBe(true);
});
test("a restored Act X mission stays open whatever the open field holds", () => {
  const someX = missions.filter((m) => m.region === "act10").slice(0, 3).map((m) => m.id);
  const idx = missions.findIndex((m) => m.id === someX[2]);
  expect(isUnlocked(missions, player("new", someX), idx)).toBe(true);
});
test("the open field opens once Act IX is done", () => {
  const through9 = missions.slice(0, missions.findLastIndex((m) => m.region === "act9") + 1).map((m) => m.id);
  expect(regionEntry(missions, "act49", player("new", through9))?.region).toBe("act49");
});

test("the weather post opens in order and keeps returning players' deep survey progress", () => {
  const workshop = missions.filter(m => m.region === "act5");
  const job = missions.filter(m => m.region === "act50");
  const after = player("new", workshop.map(m => m.id));
  expect(regionEntry(missions, "act50", after)?.id).toBe("run-the-post");
  expect(isUnlocked(missions, after, missions.indexOf(job[1]))).toBe(false);

  const deep = missions.filter(m => m.region === "act6");
  const returning = player("new", [...workshop, ...deep.slice(0, 5)].map(m => m.id));
  for (const m of deep.slice(0, 6)) expect(isUnlocked(missions, returning, missions.indexOf(m))).toBe(true);
});
