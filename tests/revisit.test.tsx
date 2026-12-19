import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ExplanationReview } from "../src/components/ExplanationReview";
import { missions } from "../src/content";
import { emptySave, reducer, type SaveData } from "../src/game/save";

const mission = missions.find(m => m.id === "restore-one-file")!;
const at = "2026-12-16T14:00:00.000Z";
const restored = reducer(emptySave(), { type: "submitted", missionId: mission.id, passed: true, alsoRestores: [], support: "standard", now: at });
const missed = reducer(restored, { type: "explain", missionId: mission.id, record: { correct: false, choice: 0, at } });

function render(save: SaveData, catalog = [mission]) {
  return renderToStaticMarkup(<ExplanationReview missions={catalog} save={save} onOpen={() => {}} />);
}

test("missed explanations are optional, scoped to the selected path and hidden during replay", () => {
  expect(render(restored)).toBe("");
  expect(render(missed)).toContain("Review · " + mission.title);
  expect(render(missed, [])).toBe("");
  expect(render({ ...missed, explanationReplays: [mission.id] })).toBe("");
  expect(render({ ...missed, completions: {} })).toBe("");
  expect(missed.completions).toBe(restored.completions);
  expect(missed.reviews).toBe(restored.reviews);
});

test("a correct retry clears the reminder unless the learner still wants to revisit the idea", () => {
  const fixed = { correct: true, choice: mission.explain!.options.findIndex(o => o.correct), at };
  const retry = (selfMark?: "partly" | "missed" | "matched") =>
    reducer(missed, { type: "explain", missionId: mission.id, record: { ...fixed, selfMark } });
  expect(render(retry())).toBe("");
  expect(render(retry("matched"))).toBe("");
  expect(render(retry("partly"))).toContain("Explanations to revisit (1)");
  expect(render(retry("missed"))).toContain("Explanations to revisit (1)");
});
