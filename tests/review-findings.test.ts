// Answers that slipped through, or were turned away, in the December 2026
// review. Each wrong one has to fail and each valid one has to pass.
import { readFileSync } from "node:fs";
import { loadPyodide, type PyodideInterface } from "pyodide";
import { beforeAll, expect, test } from "vitest";
import { missions } from "../src/content";
import { SELF_ASSESSED, canStartBlindReplay, completionEvidence, skillReport } from "../src/game/rules";
import { emptySave } from "../src/game/save";
import { HARNESS_PY, passedAll, type RunResult } from "../src/python/harness";

let pyodide: PyodideInterface;
beforeAll(async () => {
  pyodide = await loadPyodide({ packageCacheDir: "public/pyodide" });
  pyodide.runPython(HARNESS_PY);
});
const byId = (id: string) => missions.find(m => m.id === id)!;

function swap(id: string, ...pairs: [string, string][]): string {
  return pairs.reduce((code, [from, to]) => {
    expect(code, id).toContain(from);
    return code.replaceAll(from, () => to);
  }, byId(id).solution);
}
function grade(id: string, code: string): RunResult {
  const m = byId(id);
  if (m.language === "sql") return JSON.parse(pyodide.globals.get("run_sql_mission")(code, m.setup, m.checks, m.hiddenChecks));
  return JSON.parse(pyodide.globals.get("run_mission")(code, m.checks, m.hiddenChecks, m.setup, m.subject));
}
const failed = (result: RunResult) => result.checks.filter(c => !c.passed).map(c => c.label);

test.each<[string, string, [string, string][]]>([
  ["plan-agent-rounds", "looks at the first needed job only", [['in task["after"]:', 'in task["after"][:1]:']]],
  ["gate-the-agent-command", "lets ask beat deny", [['if "deny" in found:', 'if "deny" in found and "ask" not in found:']]],
  ["count-human-minutes", "rounds down", [["total / accepted", "total // accepted"]]],
  ["compare-agent-trials", "wants 40 points", [["enough = 35 *", "enough = 40 *"]]],
  ["compare-agent-trials", "accepts 34 points", [["enough = 35 *", "enough = 34 *"]]],
  ["compare-agent-trials", "subtracts rates", [
    ["100 * (sum(new) * len(old) - sum(old) * len(new))", "sum(new) / len(new) - sum(old) / len(old)"], ["35 * len(old) * len(new)", "0.35"]]],
  ["sql-atomic-transfer-savepoint", "moves the credits again on a replay", [["INSERT INTO transfers (tx_id, src, dst, amount) VALUES ('xfer-1'", "INSERT OR IGNORE INTO transfers (tx_id, src, dst, amount) VALUES ('xfer-1'"]]],
  ["weigh-a-second-review", "treats 0 as no input", [['finding["input"] is None or', 'not finding["input"] or']]],
  ["weigh-a-second-review", "drops a finding when the code crashes", [["right = False", "right = True"]]],
  ["leave-it-running", "counts an error that comes and goes", [["len(errors) >= 3 and errors[-1] == errors[-2] == errors[-3]", 'errors.count(turn["error"]) >= 3']]],
  ["leave-it-running", "lets one turn go over the budget", [["spent >= max_cost", "spent > max_cost"]]],
  ["leave-it-running", "checks the limits before the result", [['        if turn["passed"]:\n            return ("done", number)\n', ""], ['            return ("turns", number)', '            return ("done" if turn["passed"] else "turns", number)\n        if turn["passed"]:\n            return ("done", number)']]],
  ["put-the-rule-where-it-holds", "enforces what no program can check", [['"enforce" if rule["checkable"] else "person"', '"enforce"']]],
  ["put-the-rule-where-it-holds", "enforces a preference", [['if rule["must_hold"]:', 'if rule["must_hold"] or rule["checkable"]:']]],
])("%s rejects an answer that %s", (id, _, pairs) => {
  expect(passedAll(grade(id, byId(id).solution))).toBe(true);
  const result = grade(id, swap(id, ...pairs));
  expect(result.error).toBeNull();
  expect(failed(result).length).toBeGreaterThan(0);
});

test("a transfer that rolls itself back passes", () => {
  const code = swap("sql-atomic-transfer-savepoint", ["INSERT INTO transfers (tx_id, src, dst, amount) VALUES ('xfer-1'", "INSERT OR ROLLBACK INTO transfers (tx_id, src, dst, amount) VALUES ('xfer-1'"]);
  expect(failed(grade("sql-atomic-transfer-savepoint", code))).toEqual([]);
});

test("an answer from before the waits fails with a reason and still runs the other checks", () => {
  const code = swap("retry-the-wire", [", sleep=time.sleep", ""], ["            sleep(2 ** attempt)", "            pass"]);
  const result = grade("retry-the-wire", code);
  expect(result.error).toBeNull();
  expect(failed(result)).toContain("request_json takes a sleep argument");
  expect(result.checks.filter(c => c.passed).length).toBeGreaterThan(5);
  expect(result.checks.find(c => c.label.startsWith("request_json takes"))).toMatchObject({ passed: false });
});

// The practice agent reads limits and permissions.
test("the practice agent reads both halves of a limit", () => {
  pyodide.globals.set("agent_source", readFileSync("src/content/agent/agent.py", "utf8"));
  const result = JSON.parse(pyodide.runPython(`
import json
ns = {"__name__": "agent"}
exec(agent_source, ns)
rules = [
    "Only change \`a.py\` and \`b.py\`.",
    "Change \`a.py\` only, not \`b.py\`.",
    "Only change \`a.py\`, and don't change \`b.py\`.",
    "Change \`a.py\` but not \`b.py\`.",
    "Leave \`b.py\` as it is, only change \`a.py\`.",
    "Keep \`b.py\` untouched.",
    "Change \`a.py\` but leave everything else unchanged.",
    "Change nothing except \`a.py\`.",
    "Do not change \`b.py\`, \`c.py\` or \`d.py\`.",
    "Do not change \`b.py\` and only change \`a.py\`.",
    "Leave \`b.py\` untouched and only edit \`a.py\`.",
    "Do not change \`b.py\`, change only \`a.py\`.",
    "Only edit \`a.py\` (not \`b.py\`).",
    "Only change:\\n- \`a.py\`\\n- \`b.py\`",
]
json.dumps([ns["limits_in"](rule) for rule in rules] + [ns["covers"](["secrets/"], "secrets/uplink.key"), ns["covers"](["secrets"], "secrets-old/x")])
`));
  expect(result).toEqual([
    [["a.py", "b.py"], []], [["a.py"], ["b.py"]], [["a.py"], ["b.py"]], [[], ["b.py"]], [["a.py"], ["b.py"]], [[], ["b.py"]],
    [["a.py"], []], [["a.py"], []], [[], ["b.py", "c.py", "d.py"]],
    [["a.py"], ["b.py"]], [["a.py"], ["b.py"]], [["a.py"], ["b.py"]], [["a.py"], ["b.py"]], [["a.py", "b.py"], []], true, false,
  ]);
});

// The optional exercise is about the learner's own project.
test("a run record has to agree with itself, and any fitting decision passes", () => {
  const id = "judge-your-own-run";
  expect(failed(grade(id, swap(id, ['"send back"', '"discard"'])))).toEqual([]);
  expect(failed(grade(id, swap(id, ['"send back"', '"accept"'])))).toEqual(["The decision fits what you found"]);
  expect(failed(grade(id, swap(id, ['"send back"', '"accept"'], [', "README.md"]', "]"])))).toEqual([]);
  expect(failed(grade(id, swap(id, ['"send back"', '"accept"'], [', "README.md"]', "]"], ['"check_passed": True', '"check_passed": False'])))).toEqual(["The decision fits what you found"]);
  expect(failed(grade(id, swap(id, ['path.startswith(entry.rstrip("/") + "/")', "path.startswith(entry)"])))).toContain("a folder covers its files");
  expect(failed(grade(id, swap(id, ['in run["may_change"]:', 'in run["may_change"][:1]:'])))).toContain("several allowed paths");
  expect(failed(grade("plan-your-own-run", byId("plan-your-own-run").starters.standard)).length).toBe(7);
});
test("the optional exercise earns no skill evidence and nothing depends on it", () => {
  const save = emptySave();
  for (const id of SELF_ASSESSED) {
    const mission = byId(id);
    save.completions[id] = [{ support: "challenge", hintsUsed: 0, submits: 1, at: "2026-01-01T00:00:00Z", viaAssessment: false }];
    for (const skill of mission.skills) {
      expect(completionEvidence(save.completions[id][0], mission, skill)).toBeNull();
      expect(skillReport(missions, save).find(r => r.id === skill)?.evidence).toBe("untried");
    }
  }
  expect(canStartBlindReplay(missions, save, "act58")).toBe(false);
  expect(missions.slice(-SELF_ASSESSED.size).map(m => m.id)).toEqual([...SELF_ASSESSED]);
});

// The feedback mission compares four labelled lines, here and in the agent.
test("feedback has to give the right pair for its own input and a command that runs tests", () => {
  const mission = byId("write-useful-feedback");
  const patterns = [...mission.checks.matchAll(/says\(r"(.+?)"\)/g)].map(m => m[1]);
  expect(patterns).toHaveLength(4);
  // The input is checked on its own and again as part of the expected pair.
  for (const pattern of [patterns[0], patterns[2], patterns[3]]) expect(mission.rootSetup).toContain(`r"${pattern}"`);
  const passes = (input: string, expected: string, check = "pytest -q", file = "proving/results.py") => {
    pyodide.globals.set("note", `File: ${file}\nInput: ${input}\nExpected: ${expected}\nCheck: ${check}\n\nThe name comes out as "Rope" now. Rope, 10 mm,2100 needs a test.`);
    pyodide.globals.set("patterns", pyodide.toPy(patterns));
    return pyodide.runPython("import re\nall(re.search(p, note, re.I | re.M) for p in patterns)") as boolean;
  };
  const ten = "Rope, 10 mm,2100", eight = "Rope, 8 mm,450";
  for (const [input, expected, check] of [
    [ten, '("Rope, 10 mm", 2100)'], [ten, "('Rope, 10 mm', 2100)"], [ten, '`("Rope, 10 mm",2100)`'], [ten, '("Rope, 10 mm", 2100).'],
    [eight, '("Rope, 8 mm", 450)'], ["`" + eight + "`", '("Rope, 8 mm", 450)'],
    [ten, '("Rope, 10 mm", 2100)', "python3 -m pytest"], [ten, '("Rope, 10 mm", 2100)', "`pytest`, with a test for that line"],
    [ten, '\t("Rope, 10 mm", 2100)'], [ten, '** ("Rope, 10 mm", 2100)'],
  ]) expect(passes(input, expected, check), `${input} -> ${expected}, ${check}`).toBe(true);
  for (const [input, expected, check, file] of [
    [ten, ""], [ten, ten], [ten, ten + " should work"], [ten, '("Rope", 2100)'], [ten, '("Rope, 10 mm", 450)'], [ten, '("Rope, 10 mm", 2000)'],
    [ten, '("Rope, 10 mm", 21000)'], [ten, '("Rope, 8 mm", 450)'], [eight, '("Rope, 10 mm", 2100)'],
    [ten, 'parse_line("Rope, 10 mm,2100") == ("Rope, 10 mm", 2000)'], [ten, 'not ("Rope, 10 mm", 2100)'], ["Blue rope,2200", '("Blue rope", 2200)'],
    [ten, '("rope, 10 mm", 2100)'], [ten, '("Rope, 10 mm", 2100)', "python3 pytest -q"],
    [ten, '("Rope, 10 mm", 2100)', "python3 -m proving results.csv"], [ten, '("Rope, 10 mm", 2100)', ""], [ten, '("Rope, 10 mm", 2100)', "pytest -q", "test_results.py"],
  ]) expect(passes(input, expected, check, file), `${input} -> ${expected}, ${check}, ${file}`).toBe(false);
});
