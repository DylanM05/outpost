import { loadPyodide } from "pyodide";
import { beforeAll, expect, test } from "vitest";
import { missions } from "../src/content";
import { runJsMission } from "../src/js/harness";
import { HARNESS_PY, type RunResult } from "../src/python/harness";
import { runTsMission } from "../src/ts/harness";

function lesson(id: string) {
  const mission = missions.find(m => m.id === id);
  if (mission?.kind !== "code") throw new Error("Missing code mission " + id);
  return mission;
}

function expectRejected(result: RunResult, label: string) {
  expect(result.error).toBeNull();
  expect(result.checks.some(c => !c.passed && c.label.includes(label))).toBe(true);
}

test.each([
  ["build-js-mini-framework", "if (!valid) return null;", "", "different secret"],
  ["zod-validator", "v < minVal", "false", "inclusive bounds"],
  ["ts-discriminated-unions-never", "return assertNever(ev);", 'return "unknown";', "runtime variant"],
  ["ts-replay-load", "seen.add(row.id);", "seen.clear(); seen.add(row.id);", "another receipt"],
  ["js-merge-keystrokes", "lastKey > 1000", "lastKey >= 1000", "exactly one second"],
])("%s catches a partial implementation", async (id, original, replacement, label) => {
  const m = lesson(id);
  const run = m.language === "typescript" ? runTsMission : runJsMission;
  const result = await run(m.solution.replace(original, replacement), m.checks, m.hiddenChecks);
  expectRejected(result, label);
});

let python: Awaited<ReturnType<typeof loadPyodide>>;

beforeAll(async () => {
  python = await loadPyodide();
  python.runPython(HARNESS_PY);
});

test.each([
  ["sql-switch-frequency", /BEGIN;|COMMIT;/g, "failed insert"],
  ["sql-build-ledger-engine", /ON DELETE CASCADE/, "cascade account deletion"],
  ["sql-build-ledger-engine", /UNIQUE/, "duplicate names"],
  ["sql-build-sql-ops-warehouse", /CHECK \(hours > 0\)/, "nonpositive hours"],
  ["sql-build-sql-ops-warehouse", /CHECK \(rate > 0\)/, "nonpositive hours"],
])("%s detects a missing %s", (id, omitted, label) => {
  const m = lesson(id);
  const run = python.globals.get("run_sql_mission");
  try {
    const result = JSON.parse(run(m.solution.replace(omitted, ""), m.setup, m.checks, m.hiddenChecks));
    expectRejected(result, label);
  } finally {
    run.destroy();
  }
});
