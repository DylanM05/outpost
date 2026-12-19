import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Brief } from "../src/components/Brief";
import { PracticeCheck } from "../src/components/PracticeCheck";
import {
  feedbackFor,
  PRACTICE_AFTER_FAILS,
  practiceBanks,
  practiceFor,
  questionFor,
} from "../src/components/practiceQuestions";
import { missions, reviewMissions, systemOf } from "../src/content";
import type { Mission } from "../src/content/parse";
import { emptySave, type SaveData } from "../src/game/save";

const all = [...missions, ...reviewMissions];

function failed(mission: Mission, times: number, base: SaveData = emptySave()): SaveData {
  return { ...base, submits: { ...base.submits, [mission.id]: times } };
}

function brief(mission: Mission, save: SaveData) {
  return renderToStaticMarkup(
    <Brief
      mission={mission}
      missions={missions}
      system={systemOf(mission)}
      save={save}
      support={{ level: "standard", source: "fixed", step: null }}
      assessment={undefined}
      dispatch={() => {}}
      onOpen={() => {}}
      onOpenAtlas={() => {}}
      onReplay={() => {}}
    />,
  );
}

const first = (pred: (m: Mission) => boolean) => {
  const found = missions.find(pred);
  if (!found) throw new Error("no mission matches");
  return found;
};

const pythonLoops = first((m) => m.kind === "code" && m.language === "python" && m.skills.includes("loops"));
const sqlMission = first((m) => m.kind === "code" && m.language === "sql" && questionFor(m) !== null);
const gitMission = first((m) => m.kind === "terminal" && m.skills.includes("commits"));
const goMission = first((m) => m.language === "go");
const unrelated = first((m) => m.kind === "code" && questionFor(m) === null);

test("offered after four failed submissions, not before", () => {
  expect(practiceFor(pythonLoops, failed(pythonLoops, PRACTICE_AFTER_FAILS - 1))).toBeNull();
  expect(practiceFor(pythonLoops, failed(pythonLoops, PRACTICE_AFTER_FAILS))?.skill).toBeDefined();

  expect(brief(pythonLoops, failed(pythonLoops, 3))).not.toContain("practice-check");
  const html = brief(pythonLoops, failed(pythonLoops, 4));
  const objective = html.slice(html.indexOf('id="brief-objective"'), html.indexOf('id="brief-lesson"'));
  expect(objective).toContain("practice-check");
  expect(objective).toContain("Try a practice question");
  expect(objective).toContain('aria-expanded="false"');
  expect(objective).toContain("leaves your draft as it is");
});

test("picks a question in the mission's own language family", () => {
  expect(practiceFor(sqlMission, failed(sqlMission, 4))?.codeLabel).toBe("SQL");
  expect(practiceFor(gitMission, failed(gitMission, 4))?.skill).toBe("commits");
  expect(brief(gitMission, failed(gitMission, 4))).toContain("leaves your terminal as it is");
  // Go missions share skill ids like `functions` with Python but get no Python question.
  expect(practiceFor(goMission, failed(goMission, 9))).toBeNull();
});

test("withheld under no-help, once completed, on maintenance and for unrelated skills", () => {
  const noHelp = failed(pythonLoops, 6, { ...emptySave(), noHelp: { enabled: true } } as SaveData);
  expect(practiceFor(pythonLoops, noHelp)).toBeNull();
  expect(brief(pythonLoops, noHelp)).not.toContain("practice-check");

  const done = failed(pythonLoops, 6);
  done.completions = {
    [pythonLoops.id]: [{ at: "2026-01-01T00:00:00Z", hintsUsed: 0, submits: 6, support: "standard", viaAssessment: false }],
  };
  expect(practiceFor(pythonLoops, done)).toBeNull();
  expect(brief(pythonLoops, done)).not.toContain("practice-check");

  const review = reviewMissions.find((m) => questionFor({ ...m, reviewSkill: undefined }) !== null) ?? reviewMissions[0];
  expect(practiceFor(review, failed(review, 9))).toBeNull();
  expect(brief(review, failed(review, 9))).not.toContain("practice-check");

  expect(practiceFor(unrelated, failed(unrelated, 9))).toBeNull();
  expect(brief(unrelated, failed(unrelated, 9))).not.toContain("practice-check");
});

test("every question is well formed and every banked skill is used by a real mission", () => {
  for (const [family, bank] of Object.entries(practiceBanks())) {
    for (const [skill, q] of Object.entries(bank)) {
      expect(q!.options.length, skill).toBeGreaterThanOrEqual(2);
      expect(q!.answer, skill).toBeGreaterThanOrEqual(0);
      expect(q!.answer, skill).toBeLessThan(q!.options.length);
      for (const option of q!.options) expect(option.why.trim(), `${skill}: ${option.text}`).not.toBe("");
      const used = all.some((m) => questionFor(m)?.skill === skill);
      expect(used, `${family}/${skill} is never offered`).toBe(true);
    }
  }
});

test("questions never contain a line of the mission's solution", () => {
  for (const mission of all) {
    const q = questionFor(mission);
    if (!q) continue;
    const text = [q.prompt, q.code ?? "", ...q.options.flatMap((o) => [o.text, o.why])].join("\n");
    // Lines that do real work (assign or call), not bare syntax like `except ValueError:`.
    const lines = mission.solution
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 12 && /[=(]/.test(l));
    for (const line of lines) expect(text, `${mission.id}: ${line}`).not.toContain(line);
  }
});

test("feedback explains right and wrong answers in words", () => {
  const q = questionFor(pythonLoops)!;
  const wrong = (q.answer + 1) % q.options.length;
  expect(feedbackFor(q, q.answer).correct).toBe(true);
  expect(feedbackFor(q, wrong)).toEqual({ correct: false, why: q.options[wrong].why });

  const right = renderToStaticMarkup(
    <PracticeCheck question={q} kind="code" initialOpen initialChoice={q.answer} initialChecked />,
  );
  expect(right).toContain('aria-expanded="true"');
  expect(right).toContain('role="status"');
  expect(right).toContain("<legend>");
  expect(right).toContain("Correct.");
  expect(right).toContain("Back to my draft");

  const miss = renderToStaticMarkup(
    <PracticeCheck question={q} kind="predict" initialOpen initialChoice={wrong} initialChecked />,
  );
  expect(miss).toContain("Not this one.");
  expect(miss).toContain("Pick another answer to try again.");
  expect(miss).toContain("Back to my prediction");

  const unanswered = renderToStaticMarkup(<PracticeCheck question={q} kind="code" initialOpen />);
  expect(unanswered).not.toContain("Correct.");
  expect(unanswered).toMatch(/<button type="submit"[^>]*disabled/);
});
