// Runs plausible weak learner tests for prove-quiet-hours through the real
// harness, so each broken version needs a test that actually pins its rule.
import { readFileSync } from "node:fs";
import { loadPyodide, type PyodideInterface } from "pyodide";
import { beforeAll, expect, test } from "vitest";
import { parseMission } from "../src/content/parse";
import { HARNESS_PY, passedAll, type RunResult } from "../src/python/harness";

const FILE = "src/content/act9/03b-prove-quiet-hours.md";
const mission = parseMission(readFileSync(FILE, "utf8"), FILE);
let pyodide: PyodideInterface;

beforeAll(async () => {
  pyodide = await loadPyodide({ packageCacheDir: "public/pyodide" });
  pyodide.runPython(HARNESS_PY);
});

function run(code: string): RunResult {
  const runMission = pyodide.globals.get("run_mission");
  try {
    return JSON.parse(runMission(code, mission.checks, mission.hiddenChecks, mission.setup, mission.subject)) as RunResult;
  } finally {
    runMission.destroy();
  }
}

const passed = (code: string) => run(code).checks.map(c => c.passed);

test("the reference solution catches every broken version", () => {
  const result = run(mission.solution);
  expect(result.error).toBeNull();
  expect(passedAll(result)).toBe(true);
});

test("a daytime window, even with both edges, misses midnight and emergencies", () => {
  const code = [
    'assert should_deliver(9, 9, 17, "normal") == False',
    'assert should_deliver(17, 9, 17, "normal") == True',
  ].join("\n");
  expect(passed(code)).toEqual([true, true, false, false, false]);
});

test("an emergency outside quiet hours proves nothing about the override", () => {
  const code = [
    'assert should_deliver(23, 22, 6, "normal") == False',
    'assert should_deliver(6, 22, 6, "normal") == True',
    'assert should_deliver(12, 22, 6, "emergency") == True',
  ].join("\n");
  expect(passed(code)).toEqual([true, true, true, false, true]);
});

test("checking the end edge only on a daytime window misses the midnight edge", () => {
  const code = [
    'assert should_deliver(2, 22, 6, "normal") == False',
    'assert should_deliver(17, 9, 17, "normal") == True',
    'assert should_deliver(2, 22, 6, "emergency") == True',
  ].join("\n");
  expect(passed(code)).toEqual([true, true, true, true, false]);
});

test("feedback for a missed version points at the rule it breaks", () => {
  const missed = run('assert should_deliver(12, 9, 17, "normal") == False').checks.filter(c => !c.passed);
  expect(missed.map(c => c.detail)).toEqual([
    expect.stringContaining("cross midnight"),
    expect.stringContaining("Send one during quiet hours"),
    expect.stringContaining("the hour a window like 22 to 6 ends"),
  ]);
});

test("matching start and end hours disable quiet hours as in the broker contract", () => {
  const result = run(mission.solution + '\nassert should_deliver(9, 9, 9, "normal")');
  expect(passedAll(result)).toBe(true);
});
