import { emptySave, parseSave, reducer } from "../src/game/save";
import type { ExplainRecord } from "../src/game/explain";
import { downloadProgress } from "../src/game/saveProtection";
import { expect, test, vi } from "vitest";
import { parseMission } from "../src/content/parse";
import { allMissions } from "../src/content";

function mission(explain: string | null, assessment = true) {
  const fence = "```";
  return parseMission(`---
id: count
title: Count errors
system: Logs
symbol: instrument
scene: tests
skills: functions
assessment: ${assessment}
---
## Briefing
Read the log.
## Objective
Count errors.
## Concept
Use a dictionary.
## Hints
1. Check the key.
## Starter
${fence}python
${fence}
## Checks
${fence}python
check("counts", lambda: True)
${fence}
## Solution
${fence}python
errors = {}
${fence}
## Restored
The log is ready.
${explain === null ? "" : "## Explain\n" + explain}`, "count.md");
}

const VALID = `What happens if you delete the \`if system in errors\` check?

Model answer: The first error raises a \`KeyError\`.
There is no count yet.

1. Every count starts from 0 automatically.
   Why not: A plain dictionary has no default value.
2. (correct) The first error for each system raises a \`KeyError\`.
3. Each count resets to 1.
   Why not: That would take an assignment.
4. Warnings count too.
   Why not: The loop skips warnings.`;

test("an explain section parses into a question, model answer and options", () => {
  const prompt = mission(VALID).explain!;
  expect(prompt.question).toBe("What happens if you delete the `if system in errors` check?");
  expect(prompt.model).toBe("The first error raises a `KeyError`.\nThere is no count yet.");
  expect(prompt.options.map(o => o.correct)).toEqual([false, true, false, false]);
  expect(prompt.options[0].whyNot).toBe("A plain dictionary has no default value.");
  expect(prompt.options[1]).toEqual({
    text: "The first error for each system raises a `KeyError`.", correct: true, whyNot: "",
  });
});

test("missions without an explain section have no prompt", () => {
  expect(mission(null).explain).toBeUndefined();
});

test("practice missions can include an explain section", () => {
  const practice = mission(VALID, false);
  expect(practice.assessment).toBe(false);
  expect(practice.explain?.options).toHaveLength(4);
});

const PRACTICE_PROMPTS = [
  "repair-the-route", "restore-one-file", "repair-the-planner", "sync-the-settlements",
  "authenticated-settlements", "diagnose-the-outage", "build-your-outpost",
];

test("the practice checkpoints load their explain prompts", () => {
  const found = PRACTICE_PROMPTS.map(id => allMissions.find(m => m.id === id));
  for (const m of found) {
    expect(m?.assessment).toBe(false);
    expect(m?.explain?.options.filter(o => o.correct)).toHaveLength(1);
  }
  const positions = found.map(m => m!.explain!.options.findIndex(o => o.correct));
  expect(new Set(positions).size).toBeGreaterThanOrEqual(3);
});

test.each([
  ["no model answer", VALID.replace("Model answer:", ""), /needs a "Model answer:"/],
  ["two models", VALID.replace("There is no count yet.", "Model answer: Another."), /exactly one "Model answer:"/],
  ["empty reason on correct option", VALID.replace("3. ", "   Why not:\n3. "), /the correct option can't have "Why not:"/],
  ["empty model", VALID.replace(/: The first[^]*?yet\./, ":"), /needs a "Model answer:"/],
  ["two correct options", VALID.replace("1. ", "1. (correct) "), /exactly one \(correct\) option/],
  ["no correct option", VALID.replace("(correct) ", ""), /exactly one \(correct\) option/],
  ["missing reason", VALID.replace(/   Why not: That.*/, ""), /option 3 needs a "Why not:" line/],
  ["reason on correct option", VALID.replace("3. ", "   Why not: No.\n3. "), /the correct option can't have "Why not:"/],
  ["two options", VALID.split("\n3.")[0], /3 or 4 options/],
  ["five options", VALID + "\n5. Extra.\n   Why not: No.", /3 or 4 options/],
  ["no question", VALID.slice(VALID.indexOf("Model answer:")), /needs a question before "Model answer:"/],
  ["empty option", VALID.replace(/4\. Warnings.*/, "4. "), /option 4 needs text/],
])("an explain section with %s fails to load", (_, broken, error) => {
  expect(() => mission(broken)).toThrow(error);
});

const record: ExplainRecord = { choice: 1, correct: true, written: "it crashes", selfMark: "partly", at: "2026-12-18T12:00:00.000Z" };

test("old saves without explanations load", () => {
  const legacy = { ...emptySave() } as Record<string, unknown>;
  delete legacy.explanations;
  expect(parseSave(JSON.stringify(legacy))).not.toBeNull();
});

test("an explanation is saved without touching progress", () => {
  const before = reducer(emptySave(), {
    type: "submitted", missionId: "restart-outpost", passed: true, support: "challenge", alsoRestores: [],
  });
  const after = reducer(before, { type: "explain", missionId: "restart-outpost", record });
  expect(after.explanations).toEqual({ "restart-outpost": record });
  expect(after).toEqual({ ...before, explanations: after.explanations });
  expect(after.completions).toBe(before.completions);
  expect(after.reviews).toBe(before.reviews);
  expect(after.rpg).toBe(before.rpg);
});

test("replay keeps the explanation and a backup round-trips it", () => {
  const saved = reducer(emptySave(), { type: "explain", missionId: "restart-outpost", record });
  const replayed = reducer(saved, { type: "replay", missionId: "restart-outpost" });
  expect(parseSave(JSON.stringify(replayed))?.explanations?.["restart-outpost"]).toEqual(record);
});

test("malformed explanation records are rejected", () => {
  for (const bad of [
    null, { x: null }, { x: { ...record, choice: -1 } }, { x: { ...record, choice: 0.5 } },
    { x: { ...record, choice: "1" } }, { x: { ...record, correct: "yes" } },
    { x: { ...record, selfMark: "great" } }, { x: { ...record, at: "tomorrow" } },
    { x: { ...record, written: 5 } }, [record],
  ]) expect(parseSave(JSON.stringify({ ...emptySave(), explanations: bad }))).toBeNull();
});

test("invalid replay lists are rejected", () => {
  for (const explanationReplays of [{}, [false], null]) {
    expect(parseSave(JSON.stringify({ ...emptySave(), explanationReplays }))).toBeNull();
  }
});

test("a downloaded progress backup restores the explanation", async () => {
  const link = { href: "", click() {} };
  vi.stubGlobal("document", { createElement: () => link });
  try {
    downloadProgress(reducer(emptySave(), { type: "explain", missionId: "restart-outpost", record }));
    const backup = await (await fetch(link.href)).text();
    expect(parseSave(backup)?.explanations?.["restart-outpost"]).toEqual(record);
  } finally {
    vi.unstubAllGlobals();
  }
});
