import { expect, test } from "vitest";
import { missions, reviewMissions } from "../src/content";
import { maintenanceCalls, DAY } from "../src/game/maintenance";
import { diffRpgReward, emptyRpgState } from "../src/game/rpg";
import { emptySave, reducer, type SaveData } from "../src/game/save";
import { shiftAssignments } from "../src/game/shift";

const now = Date.parse("2026-10-12T16:00:00Z");
const first = missions[0];
const initial = { ...emptySave(), rpg: emptyRpgState() };

function pass(save: SaveData, missionId: string, time = now, support: "guided" | "challenge" = "challenge") {
  return reducer(save, { type: "submitted", missionId, passed: true, support, alsoRestores: [], now: new Date(time).toISOString() });
}

function plan(save: SaveData, time = now) {
  return shiftAssignments({
    missions, current: first, track: "python", calls: maintenanceCalls(missions, reviewMissions, save),
    now: time, save, rpg: save.rpg ?? emptyRpgState(),
  });
}

test("the shift keeps unfinished work, then offers a guided repair for a one-time mastery upgrade", () => {
  expect(plan(initial)).toEqual([{ kind: "campaign", mission: first }]);
  const guided = pass(initial, first.id, now, "guided");
  expect(plan(guided)).toEqual([
    { kind: "campaign", mission: missions[1] },
    { kind: "mastery", mission: first },
  ]);
  const replay = reducer(guided, { type: "replay", missionId: first.id });
  const upgraded = pass(replay, first.id);
  expect(upgraded.rpg?.masteryUpgraded).toContain(first.id);
  expect(plan(upgraded).some((a) => a.kind === "mastery")).toBe(false);
  expect(pass(upgraded, first.id).rpg?.xp).toBe(upgraded.rpg?.xp);
});

test("a due call takes priority and resuming preserves its draft", () => {
  const ready = pass(initial, reviewMissions[0].prerequisite!);
  expect(plan(ready, now + DAY - 1).some((a) => a.kind === "maintenance")).toBe(false);
  const assignment = plan(ready, now + DAY)[0];
  if (assignment.kind !== "maintenance") throw new Error("Expected a due call");
  const { mission, skill, state } = assignment.call;
  const start = { type: "review-start", skill, missionId: mission.id, state, now: new Date(now + DAY).toISOString() } satisfies Parameters<typeof reducer>[1];
  const edited = reducer(reducer(ready, start), { type: "edit", missionId: mission.id, code: "draft" });
  expect(reducer(edited, start).drafts[mission.id]).toBe("draft");
});

test("order alerts fire once per threshold and reset across local dates", () => {
  const alert = (prev: SaveData, next: SaveData) =>
    diffRpgReward(prev, next)?.events.find((event) => event.kind === "orders-ready");
  const one = pass(initial, first.id);
  expect(alert(initial, one)?.action).toBe("depot");
  const replay = pass(one, first.id);
  expect(alert(one, replay)).toBeUndefined();
  const nextDay = pass(replay, missions[1].id, now + DAY);
  expect(alert(replay, nextDay)?.title).toBe("Daily order complete");
  const claimed = reducer(nextDay, { type: "rpg-claim-order", orderId: "checkin", now: new Date(now + DAY).toISOString() });
  expect(alert(nextDay, claimed)).toBeUndefined();
  expect(claimed.rpg?.xp).toBe((nextDay.rpg?.xp ?? 0) + 40);
});
