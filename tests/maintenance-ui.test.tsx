import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Game } from "../src/components/Game";
import { Maintenance } from "../src/components/Maintenance";
import { missions, regionOf, reviewMissions } from "../src/content";
import { trackOfRegion } from "../src/content/regions";
import { DAY, maintenanceCalls } from "../src/game/maintenance";
import { emptySave, reducer } from "../src/game/save";

function ready() {
  const now = Date.now();
  const save = emptySave();
  save.profile = { experience: "new", background: [], support: "guided" };
  save.completions["restore-power"] = [{ at: new Date(now - 2 * DAY).toISOString(), support: "guided", hintsUsed: 1, submits: 1, viaAssessment: false }];
  const call = maintenanceCalls(missions, reviewMissions, save)[0];
  return reducer(save, { type: "review-start", skill: call.skill, missionId: call.mission.id, state: call.state });
}

test("a maintenance mission renders in the full game with independent instructions and no concept label", () => {
  const save = ready();
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toContain('id="mission-title" tabindex="-1">Split the reserve');
  expect(html).toContain("Return to campaign");
  expect(html).toContain("Resume call");
  expect(html).toContain("Need a reminder?");
  expect(html).not.toContain("Lesson:");
  expect(html).not.toContain("Replay this mission");
  expect(html).toMatch(/<select disabled="">/);
});

test("a completed maintenance call stays viewable after reload but cannot be resubmitted", () => {
  let save = ready();
  save = reducer(save, { type: "review-submitted", skill: "functions", missionId: save.currentMission!, round: 0, passed: true });
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toContain("Maintenance complete. The next call");
  expect(html).toMatch(/class="submit" disabled=""/);
  expect(html).toMatch(/class="run" disabled=""/);
  expect(html).not.toContain("Resume call");
});

test("the queue explains an empty state without requiring a calendar wait to continue the campaign", () => {
  const html = renderToStaticMarkup(<Maintenance calls={[]} now={Date.now()} dispatch={() => {}} onOpen={() => {}} />);
  expect(html).toContain("none due");
  expect(html).toContain("Your first maintenance call arrives a day after you restore a system that unlocks spaced review.");
  expect(html).toContain("Calls never block your campaign");
});

test("maintenance queue shows act badges", () => {
  const now = Date.now();
  const readySave = ready();
  const dueCalls = maintenanceCalls(missions, reviewMissions, readySave);
  const queueHtml = renderToStaticMarkup(<Maintenance calls={dueCalls} now={now} dispatch={() => {}} onOpen={() => {}} />);
  expect(queueHtml).toContain('class="act-plate"');
  expect(queueHtml).toContain("Act I");
});

test("Return to campaign targets the active maintenance call’s track", () => {
  const now = Date.now();
  const jsReview = reviewMissions.find((m) => trackOfRegion(regionOf(m)) === "javascript")!;
  const jsSave = emptySave();
  jsSave.currentMission = jsReview.id;
  jsSave.profile = { experience: "new", background: [], support: "guided" };
  jsSave.reviews[jsReview.reviewSkill!] = {
    dueAt: new Date(now - DAY).toISOString(),
    step: 0,
    round: 0,
    active: true,
    missionId: jsReview.id,
  };

  const html = renderToStaticMarkup(<Game save={jsSave} profile={jsSave.profile} dispatch={() => {}} />);
  const firstJsMission = missions.find(m => trackOfRegion(m.region) === "javascript")!;
  expect(html).toContain(`value="${firstJsMission.id}">Return to campaign</button>`);
});

test.each([
  ["streams", "act41"],
  ["git-history", "act5"],
] as const)("a %s review returns a route learner to the next main-road repair", (skill, region) => {
  const save = emptySave();
  save.profile = { experience: "new", background: [], support: "guided" };
  const next = missions.find(m => m.region === region)!;
  const at = new Date(Date.now() - 2 * DAY).toISOString();
  for (const m of missions.slice(0, missions.indexOf(next))) {
    if (m.region === "act51" || m.region === "act52") continue;
    save.completions[m.id] = [{ at, support: "guided", hintsUsed: 0, submits: 1, viaAssessment: false }];
  }
  const call = maintenanceCalls(missions, reviewMissions, save).find(c => c.skill === skill)!;
  const active = reducer(save, { type: "review-start", skill: call.skill, missionId: call.mission.id, state: call.state });
  const html = renderToStaticMarkup(<Game save={active} profile={save.profile} dispatch={() => {}} />);
  expect(html).toContain(`value="${next.id}">Return to campaign</button>`);
  expect(html).toContain("Maintenance call at the " + call.mission.system.toLowerCase());
});
