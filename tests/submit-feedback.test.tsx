import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Bench, type BenchProps, type RunRecord } from "../src/components/Bench";
import { discrepancy, nextFailedSubmits, submitFeedback } from "../src/components/feedback";
import { TerminalBench } from "../src/components/TerminalBench";
import { allMissions } from "../src/content";
import type { Mission } from "../src/content/parse";
import type { CheckResult, RunError, RunResult } from "../src/python/harness";

const codeMission = allMissions.find((m) => m.kind === "code" && m.language === "python" && !m.inspection && !m.assessment)!;
const sqlMission = allMissions.find((m) => m.kind === "code" && m.language === "sql")!;
const predictMission = allMissions.find((m) => m.kind === "predict")!;
const terminalMission = allMissions.find((m) => m.kind === "terminal")!;

const check = (label: string, passed: boolean, detail = "", hidden = false): CheckResult => ({ label, passed, detail, hidden });
const result = (checks: CheckResult[], error: RunError | null = null, stdout = ""): RunResult => ({
  stdout, stdoutTruncated: false, error, checks, events: [],
});
const record = (missionId: string, failedSubmits: number, res: RunResult, mode: RunRecord["mode"] = "submit", prediction?: string): RunRecord => ({
  missionId, mode, outcome: { kind: "finished", result: res }, key: 1, failedSubmits, prediction,
});

const failing = result([
  check("total([1, 2])", true),
  check("total([])", false, "Expected 0, got None."),
  check("total([5])", false, "Expected 5, got 4."),
]);

test("the count rises only on failed submissions and resets on a pass or another mission", () => {
  let previous: RunRecord | null = null;
  const step = (mode: RunRecord["mode"], passed: boolean, missionId = "a") => {
    const failedSubmits = nextFailedSubmits(previous, missionId, mode, passed);
    previous = { ...record(missionId, failedSubmits, failing, mode) };
    return failedSubmits;
  };
  expect(step("submit", false)).toBe(1);
  expect(step("run", false)).toBe(1);
  expect(step("run", true)).toBe(1);
  expect(step("submit", false)).toBe(2);
  expect(step("submit", false)).toBe(3);
  expect(step("submit", false, "b")).toBe(1);
  expect(step("submit", false)).toBe(1);
  expect(step("submit", false)).toBe(2);
  expect(step("submit", true)).toBe(0);
  expect(step("submit", false)).toBe(1);
  // Replay, opening a mission, or a new blind run clear the record entirely.
  expect(nextFailedSubmits(null, "a", "submit", false)).toBe(1);
  expect(nextFailedSubmits(null, "a", "run", false, 2)).toBe(2);
  expect(nextFailedSubmits(null, "a", "submit", false, 2)).toBe(3);
});

test("the first failure and any Run add nothing", () => {
  expect(submitFeedback(codeMission, record(codeMission.id, 1, failing))).toBeNull();
  expect(submitFeedback(codeMission, record(codeMission.id, 0, failing))).toBeNull();
  expect(submitFeedback(codeMission, record(codeMission.id, 4, failing, "run"))).toBeNull();
});

test("the second failure spotlights the first visible failed test and names the difference", () => {
  const feedback = submitFeedback(codeMission, record(codeMission.id, 2, failing))!;
  expect(feedback.spotlight).toBe(1);
  expect(feedback.subject).toEqual({ text: "total([])", code: true });
  expect(feedback.focus).toMatch(/gave back nothing/);
  expect(feedback.cue).toBeNull();
});

test("later failures add a debugging step that changes each time, then holds", () => {
  const cues = [3, 4, 5, 6].map((n) => submitFeedback(codeMission, record(codeMission.id, n, failing))!.cue);
  expect(cues[0]).toMatch(/print the variable/i);
  expect(cues[1]).toMatch(/condition/);
  expect(cues[2]).toMatch(/smallest input/);
  expect(cues[3]).toBe(cues[2]);
  expect(new Set(cues.slice(0, 3)).size).toBe(3);
});

test("hidden failures are never spotlighted or quoted", () => {
  const hiddenOnly = result([check("total([1])", true), check("secret edge case", false, "Expected 0, got 1.", true)]);
  const feedback = submitFeedback(codeMission, record(codeMission.id, 3, hiddenOnly))!;
  expect(feedback.spotlight).toBeNull();
  expect(feedback.subject).toBeNull();
  expect(feedback.focus).toMatch(/hidden test/);
  expect(JSON.stringify(feedback)).not.toMatch(/secret edge case|Expected 0/);

  const mixed = result([check("secret", false, "", true), check("visible", false, "Expected 1, got 2.")]);
  expect(submitFeedback(codeMission, record(codeMission.id, 2, mixed))!.spotlight).toBe(1);
});

test("errors point at the line, with syntax and runtime steps of their own", () => {
  const syntax = result([], { phase: "syntax", type: "SyntaxError", message: "invalid syntax", line: 7 });
  const s = submitFeedback(codeMission, record(codeMission.id, 3, syntax))!;
  expect(s.focus).toMatch(/line 7/);
  expect(s.cue).toMatch(/bracket/);

  const runtime = result([check("x", false)], { phase: "runtime", type: "TypeError", message: "bad", line: 3 });
  const r = submitFeedback(codeMission, record(codeMission.id, 3, runtime))!;
  expect(r.focus).toMatch(/stopped at line 3/);
  expect(r.cue).toMatch(/print each value/);

  const sqlError = result([], { phase: "runtime", type: "OperationalError", message: "no such column", line: 2 });
  expect(submitFeedback(sqlMission, record(sqlMission.id, 3, sqlError))!.cue).toMatch(/schema/);
});

test("a timeout gets a loop cue; a crashed runtime gets nothing", () => {
  const timeout: RunRecord = { missionId: codeMission.id, mode: "submit", outcome: { kind: "timeout", seconds: 5 }, key: 1, failedSubmits: 3 };
  expect(submitFeedback(codeMission, timeout)!.cue).toMatch(/loop/);
  const crashed: RunRecord = { ...timeout, outcome: { kind: "failed", message: "boom" } };
  expect(submitFeedback(codeMission, crashed)).toBeNull();
  // The program in a predict mission, and the checks in a terminal one, aren't the player's.
  expect(submitFeedback(predictMission, timeout)).toBeNull();
  expect(submitFeedback(terminalMission, timeout)).toBeNull();
});

test("predictions spotlight the first wrong line without revealing the real output", () => {
  const stdout = "alpha-secret\nbeta-secret\ngamma-secret\n";
  const feedback = submitFeedback(predictMission, record(predictMission.id, 3, result([], null, stdout), "submit", "alpha-secret\nwrong\n"))!;
  expect(feedback.spotlight).toBe(1);
  expect(feedback.focus).toMatch(/line 2/);
  expect(feedback.cue).toMatch(/Trace the program/);
  expect(JSON.stringify(feedback)).not.toMatch(/beta-secret|gamma-secret/);

  const short = submitFeedback(predictMission, record(predictMission.id, 2, result([], null, stdout), "submit", "alpha-secret\nbeta-secret\n"))!;
  expect(short.focus).toMatch(/first 2 lines match/);
  // The program itself failing is a mission fault, not the player's.
  const broken = result([], { phase: "runtime", type: "Error", message: "x", line: 1 });
  expect(submitFeedback(predictMission, record(predictMission.id, 3, broken, "submit", "a"))).toBeNull();
});

test("terminal feedback names the failed check and suggests inspecting its state", () => {
  const res = result([check("notes.txt is in ~/archive", false, "No file at ~/archive/notes.txt.")]);
  const feedback = submitFeedback(terminalMission, record(terminalMission.id, 3, res))!;
  expect(feedback.subject).toEqual({ text: "notes.txt is in ~/archive", code: false });
  expect(feedback.cue).toMatch(/ls -la/);
  const fault = result([], { phase: "runtime", type: "Error", message: "checks broke", line: null });
  expect(submitFeedback(terminalMission, record(terminalMission.id, 3, fault))).toBeNull();
});

test("discrepancies are described by kind", () => {
  expect(discrepancy("3", "4")).toMatch(/off by one/);
  expect(discrepancy("3", "10")).toMatch(/too large/);
  expect(discrepancy("'5'", "5")).toMatch(/type differs/);
  expect(discrepancy("'Hello'", "'hello'")).toMatch(/capital/);
  expect(discrepancy("[1, 2, 3]", "[1, 2]")).toMatch(/2 items where 3 are expected/);
  expect(discrepancy("[1, (2, 3)]", "[1, (2, 4)]")).toMatch(/right number of items/);
  expect(discrepancy("True", "False")).toMatch(/opposite/);
  expect(discrepancy("'Ada'", "None")).toMatch(/return/);
  expect(discrepancy("'Ada'", "None", true)).toMatch(/NULL/);
});

function props(mission: Mission, run: RunRecord | null, extra: Partial<BenchProps> = {}): BenchProps {
  return {
    mission, code: mission.kind === "predict" ? "a" : mission.starters.standard, edited: false,
    support: { level: "standard", source: "fixed", step: null }, busy: null, runnerStatus: "ready", run,
    systemOnline: false, next: null, onEdit() {}, onReset() {}, onExecute() {}, onOpen() {},
    confidence: null, onConfidence() {}, easierStart: null, onEasierStart() {}, onVerdict: () => null, ...extra,
  };
}

test("the bench shows the note and spotlight only from the second failed submit, and not in no-help", () => {
  const render = (n: number, extra: Partial<BenchProps> = {}) =>
    renderToStaticMarkup(<Bench {...props(codeMission, record(codeMission.id, n, failing), extra)} />);
  const first = render(1);
  expect(first).not.toContain("submit-feedback");
  expect(first).not.toContain("Start here");
  expect(first).toContain("Expected");

  const second = render(2);
  expect(second).toContain('aria-label="Where to look next"');
  expect(second.match(/class="fail spotlight"/g)).toHaveLength(1);
  expect(second).toContain("Start here");
  expect(second).not.toContain("Debug step");

  expect(render(3)).toContain("Debug step");
  const noHelp = render(3, { noHelp: true });
  expect(noHelp).not.toContain("submit-feedback");
  expect(noHelp).not.toContain("Start here");
});

test("the predict bench highlights the line, and the terminal bench the check", () => {
  const predict = renderToStaticMarkup(
    <Bench {...props(predictMission, record(predictMission.id, 2, result([], null, "one\ntwo\n"), "submit", "one\nthree\n"))} />,
  );
  expect(predict).toContain("Start at line 2");
  expect(predict).not.toContain(">two<");
  expect(predict.match(/class="fail spotlight"/g)).toHaveLength(1);

  const terminal = renderToStaticMarkup(
    <TerminalBench {...props(terminalMission, record(terminalMission.id, 2, result([check("a", true), check("b exists", false)])))} />,
  );
  expect(terminal).toContain("<q>b exists</q>");
  expect(terminal.match(/class="fail spotlight"/g)).toHaveLength(1);
});
