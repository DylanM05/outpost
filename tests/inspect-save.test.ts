import { expect, test } from "vitest";
import { emptySave, parseSave, reducer } from "../src/game/save";

test("a wrong verdict counts as a submission", () => {
  const s = reducer(emptySave(), { type: "verdict", missionId: "m", flagged: [2], correct: false });
  expect(s.submits.m).toBe(1); expect(s.verdicts?.m).toBeUndefined();
});
test("a right verdict is remembered and isn't a submission", () => {
  const s = reducer(emptySave(), { type: "verdict", missionId: "m", flagged: [3], correct: true });
  expect(s.verdicts?.m).toEqual([3]); expect(s.submits.m).toBeUndefined();
});
test("replay clears the verdict", () => {
  const s = reducer(reducer(emptySave(), { type: "verdict", missionId: "m", flagged: [3], correct: true }), { type: "replay", missionId: "m" });
  expect(s.verdicts?.m).toBeUndefined();
});
test("old saves load without verdicts", () => {
  const raw = JSON.stringify(emptySave()); // has no verdicts key
  expect(parseSave(raw)?.verdicts).toBeUndefined();
});
test("a malformed verdicts field is dropped, not fatal", () => {
  expect(parseSave(JSON.stringify({ ...emptySave(), verdicts: { m: "x" } }))).not.toBeNull();
});

test.each([null, [], "bad", { m: [1.5] }, { m: "x" }])("discards invalid verdicts %j", verdicts => {
  const save = parseSave(JSON.stringify({ ...emptySave(), verdicts }));
  expect(save).not.toBeNull();
  expect(save?.verdicts).toBeUndefined();
});
test("both kinds of accepted verdict survive a reload", () => {
  const verdicts = { m: [2, 4], clean: [] };
  expect(parseSave(JSON.stringify({ ...emptySave(), verdicts }))?.verdicts).toEqual(verdicts);
});

test("replaying an inspection preserves an assessment replay across reloads", () => {
  const charger = "inspect-the-charger";
  const assessment = "restart-outpost";
  const record = { choice: 0, correct: true, at: new Date().toISOString() };
  const inspected = reducer(emptySave(), { type: "verdict", missionId: charger, flagged: [2], correct: true });
  const answered = reducer(inspected, { type: "explain", missionId: assessment, record });
  const replay = reducer(answered, { type: "replay", missionId: assessment, hideExplanation: true });
  expect(replay.verdicts?.[charger]).toEqual([2]);

  const again = reducer(replay, { type: "replay", missionId: charger });
  const loaded = parseSave(JSON.stringify(again));
  expect(loaded?.verdicts?.[charger]).toBeUndefined();
  expect(loaded?.explanationReplays).toContain(assessment);
  expect(loaded?.explanations?.[assessment]).toEqual(record);
});
