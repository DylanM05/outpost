import { maintenanceCalls } from "../src/game/maintenance";
import { emptyRpgState, hasCleanCredit } from "../src/game/rpg";
import { expect, test } from "vitest";
import { missions } from "../src/content";
import type { Mission } from "../src/content/parse";
import { isIndependent, skillReport } from "../src/game/rules";
import { emptySave, parseSave, reducer, type Completion, type SaveData } from "../src/game/save";

const terminal = missions.find((m) => m.kind === "terminal" && !m.assessment)!;
const code = missions.find((m) => m.kind === "code" && !m.assessment && !m.reviewSkill)!;
const guided = (extra: Partial<Completion> = {}): Completion => ({
  support: "guided", hintsUsed: 0, submits: 1, at: "2026-01-01T12:00:00.000Z", viaAssessment: false, ...extra,
});

// A one-mission catalog keeps other missions from supplying evidence.
function evidence(mission: Mission, completions: Completion[], save: SaveData = emptySave()) {
  const report = skillReport([mission], { ...save, completions: { [mission.id]: completions } });
  return report.find((s) => s.id === mission.skills[0])!.evidence;
}

test("fixtures: terminal missions give the same start at every level", () => {
  expect(terminal).toBeDefined();
  expect(new Set(Object.values(terminal.starters)).size).toBe(1);
  expect(code.starters.guided).not.toBe(code.starters.standard);
});

test("an unaided Guided terminal solve demonstrates the skill", () => {
  expect(evidence(terminal, [guided()])).toBe("demonstrated");
  expect(isIndependent(guided(), terminal)).toBe(true);
});

test("hints, the reference solution, and assessment side effects still don't count", () => {
  expect(evidence(terminal, [guided({ hintsUsed: 1 })])).toBe("practiced");
  expect(evidence(terminal, [guided({ solutionViewed: true })])).toBe("practiced");
  expect(evidence(terminal, [guided({ viaAssessment: true })])).toBe("untried");
});

test("ordinary code and completion-only checks are unchanged", () => {
  expect(evidence(code, [guided()])).toBe("practiced");
  expect(evidence(code, [guided({ support: "standard" })])).toBe("demonstrated");
  expect(isIndependent(guided())).toBe(false);
  expect(isIndependent(guided(), code)).toBe(false);
});

test("historical saves with Guided terminal completions are read as demonstrated", () => {
  const raw = JSON.stringify({ ...emptySave(), completions: { [terminal.id]: [guided()] } });
  const loaded = parseSave(raw)!;
  expect(loaded.completions[terminal.id]?.[0].support).toBe("guided");
  expect(evidence(terminal, loaded.completions[terminal.id]!, loaded)).toBe("demonstrated");
});

test("a Guided terminal solve recorded by the reducer demonstrates the skill", () => {
  const save = reducer(emptySave(), {
    type: "submitted", missionId: terminal.id, passed: true, support: "guided", alsoRestores: [],
  });
  expect(save.completions[terminal.id]?.[0].support).toBe("guided");
  expect(evidence(terminal, save.completions[terminal.id]!, save)).toBe("demonstrated");
});

test("an unaided terminal pass already has clean credit and starts the review clock", () => {
  const save = { ...emptySave(), completions: { [terminal.id]: [guided()] } };
  const review = { ...terminal, id: "review", reviewSkill: terminal.skills[0], prerequisite: terminal.id };
  expect(maintenanceCalls([terminal], [review], save)[0].state.independentAt).toBe(guided().at);
  const rpg = emptyRpgState(false, guided().at);
  expect(hasCleanCredit(rpg, terminal.id, [guided()], terminal.kind)).toBe(true);
  expect(hasCleanCredit(rpg, terminal.id, [guided({ hintsUsed: 1 })], terminal.kind)).toBe(false);
});
