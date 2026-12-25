// Runs every mission's reference solution and starter code through the real
// harness, so a broken mission fails here instead of in front of a player.
import { readFileSync } from "node:fs";
import { preparePackages } from "../src/python/packages";
import { loadClang, runCMission } from "../src/c/harness";
import { runGoMission } from "../src/go/harness";
import { loadPyodide, type PyodideInterface } from "pyodide";
import { beforeAll, describe, expect, test } from "vitest";
import { allMissions, missions, reviewMissions, systems, systemsIn } from "../src/content";
import { SUPPORT_LEVELS, type Language } from "../src/content/parse";
import { placement, suggestedSupport } from "../src/content/placement";
import { REGIONS, TRACKS, regionMeta } from "../src/content/regions";
import { comparePrediction, outputLines } from "../src/game/predict";
import { changedOutsideFaults } from "../src/game/inspect";
import { runJsMission } from "../src/js/harness";
import { runTsMission } from "../src/ts/harness";
import { HARNESS_PY, passedAll, type RunResult } from "../src/python/harness";

let pyodide: PyodideInterface;
let clang: ReturnType<typeof loadClang> | undefined;
let go: Promise<WebAssembly.Module> | undefined;

beforeAll(async () => {
  pyodide = await loadPyodide({ packageCacheDir: "public/pyodide" });
  pyodide.runPython(HARNESS_PY);
});

// Several tests ask for the same run: a mission's starters are often identical,
// and two tests look at its solution. Keep the results for one mission at a time.
const recent = new Map<string, Promise<RunResult>>();
let recentMission = "";

function run(language: Language, code: string, checks: string, hidden = "", setup = "", subject = ""): Promise<RunResult> {
  const mission = JSON.stringify([language, checks, setup, subject]);
  if (mission !== recentMission) recent.clear();
  recentMission = mission;
  const key = JSON.stringify([code, hidden]);
  const result = recent.get(key) ?? runFresh(language, code, checks, hidden, setup, subject);
  recent.set(key, result);
  return result;
}

async function runFresh(language: Language, code: string, checks: string, hidden: string, setup: string, subject: string): Promise<RunResult> {
  if (language === "c") {
    clang ??= loadClang();
    return runCMission(await clang, code, checks, hidden, setup);
  }
  if (language === "go") {
    go ??= WebAssembly.compile(readFileSync("node_modules/@browserrun/go/yaegi.wasm"));
    return runGoMission(await go, code, checks, hidden, setup);
  }
  if (language === "javascript") {
    return runJsMission(code, checks, hidden);
  }
  if (language === "typescript") {
    return runTsMission(code, checks, hidden);
  }
  if (language === "sql") {
    const runSqlMission = pyodide.globals.get("run_sql_mission");
    try {
      return JSON.parse(runSqlMission(code, setup, checks, hidden)) as RunResult;
    } finally {
      runSqlMission.destroy();
    }
  }
  await preparePackages(pyodide, setup);
  const runMission = pyodide.globals.get("run_mission");
  try {
    return JSON.parse(runMission(code, checks, hidden, setup, subject)) as RunResult;
  } finally {
    runMission.destroy();
  }
}

test("mission ids are unique", () => {
  expect(new Set(allMissions.map((m) => m.id)).size).toBe(allMissions.length);
});

// A region still being written may not have its final mission yet.
test.each(REGIONS.map((r) => r.id))("%s has at most one assessment: its last mission, in a system of its own", (region) => {
  const inRegion = missions.filter((m) => m.region === region);
  expect(inRegion.length).toBeGreaterThan(0);
  const assessments = inRegion.filter((m) => m.assessment);
  expect(assessments.length).toBeLessThanOrEqual(1);
  if (assessments.length === 1) {
    expect(assessments[0]).toBe(inRegion.at(-1));
    expect(systemsIn(region).at(-1)!.missions).toEqual([inRegion.at(-1)]);
  }
});

test("Kestrel Ridge ends with its assessment", () => {
  expect(missions.filter((m) => m.region === REGIONS[0].id).at(-1)!.assessment).toBe(true);
});

test("systems don't span regions", () => {
  for (const system of systems) expect(new Set(system.missions.map((m) => m.region))).toEqual(new Set([system.region]));
});

test("every system has a distinct name", () => {
  expect(new Set(systems.map((s) => s.name)).size).toBe(systems.length);
});

const codeMissions = allMissions.filter((m) => m.kind === "code");
const predictMissions = missions.filter((m) => m.kind === "predict");

test("each prediction objective has its own tracing task", () => {
  const seen = new Map<string, string>();
  for (const mission of predictMissions) {
    const objective = mission.objective.trim();
    expect(seen.get(objective), `Repeated prediction objective in ${mission.id}`).toBeUndefined();
    seen.set(objective, mission.id);
  }
});

const testMissions = codeMissions.filter((m) => m.setup.trim() === "python-tests");

test("test-writing missions exist", () => expect(testMissions.length).toBeGreaterThan(0));

test("a subject appears exactly when the setup is python-tests", () => {
  for (const m of codeMissions) expect(m.subject.trim() !== "").toBe(m.setup.trim() === "python-tests");
});

test("test-writing: a distinct iterator does not catch any duplicate bugs", async () => {
  const m = testMissions.find(m => m.id === "prove-the-duplicate-check")!;
  const result = await run("python", "assert not has_duplicate(iter([1, 2, 3]))", m.checks, m.hiddenChecks, m.setup, m.subject);
  expect(result.error).toBeNull();
  expect(result.checks.map(c => c.passed)).toEqual([true, true, false, false, false]);
});

test("test-writing: sorting a tuple cannot demonstrate that the input list stays unchanged", async () => {
  const m = testMissions.find(m => m.id === "prove-the-loading-order")!;
  const code = 'assert loading_order((("B", 1), ("C", 2), ("A", 2))) == [("A", 2), ("C", 2), ("B", 1)]';
  const result = await run("python", code, m.checks, m.hiddenChecks, m.setup, m.subject);
  expect(result.error).toBeNull();
  expect(result.checks.map(c => c.passed)).toEqual([true, true, true, true, false]);
});

describe.each(testMissions)("$id (test-writing)", (mission) => {
  test("assert True alone fails", async () => {
    const r = await run("python", "assert True\n", mission.checks, mission.hiddenChecks, mission.setup, mission.subject);
    expect(passedAll(r)).toBe(false);
  });
  test("Run shows only the built-ins and visible versions", async () => {
    const result = await run("python", mission.starters.guided, mission.checks, "", mission.setup, mission.subject);
    expect(result.error).toBeNull();
    expect(result.checks.slice(0, 2).map(c => c.label)).toEqual(["Your tests use assert", expect.stringMatching(/^Your tests call /)]);
    expect(result.checks.slice(2).map(c => c.label)).toEqual(mission.checks.includes("caught(") ? ["Catch broken version 1"] : []);
  });
  test("the subject is valid Python", () => {
    expect(() => pyodide.runPython(`compile(${JSON.stringify(mission.subject)}, "subject", "exec")`)).not.toThrow();
  });
});

describe.each(codeMissions)("$id", (mission) => {
  test("the reference solution passes every check, including hidden ones", async () => {
    const result = await run(mission.language, mission.solution, mission.checks, mission.hiddenChecks, mission.setup, mission.subject);
    expect(result.error).toBeNull();
    expect(result.checks.filter((c) => !c.passed)).toEqual([]);
    expect(passedAll(result)).toBe(true);
  });

  test.each(SUPPORT_LEVELS)("the %s starter code doesn't already pass", async (level) => {
    if (mission.inspection?.faults.length === 0) return;
    const result = await run(mission.language, mission.starters[level], mission.checks, mission.hiddenChecks, mission.setup, mission.subject);
    expect(passedAll(result)).toBe(false);
  });

  test("hidden checks are marked hidden", async () => {
    const result = await run(mission.language, mission.solution, mission.checks, mission.hiddenChecks, mission.setup, mission.subject);
    const hidden = result.checks.filter((c) => c.hidden).length;
    expect(hidden > 0).toBe(mission.hiddenChecks.trim() !== "");
  });
});

test.each([
  ["sync-the-settlements", "authenticated-settlements"],
  ["authenticated-settlements", "connect-the-settlements"],
  ["diagnose-the-outage", "fix-the-outage"],
  ["build-your-outpost", "ship-the-change-request"],
])("%s still works in the Challenge starter for %s", async (previous, next) => {
  const prior = missions.find(m => m.id === previous)!;
  const starter = missions.find(m => m.id === next)!.starters.challenge;
  const result = await run("python", starter, prior.checks, prior.hiddenChecks);
  expect(result.error).toBeNull();
  expect(result.checks.filter(c => !c.passed)).toEqual([]);
  expect(passedAll(result)).toBe(true);
});

describe.each(predictMissions)("$id", (mission) => {
  test("the program runs and prints what the Output section says", async () => {
    const result = await run(mission.language, mission.program, "", "", mission.setup, mission.subject);
    expect(result.error).toBeNull();
    expect(outputLines(result.stdout)).toEqual(outputLines(mission.expectedOutput));
  });

  test("the expected output passes and an empty prediction doesn't", async () => {
    const { stdout } = await run(mission.language, mission.program, "", "", mission.setup, mission.subject);
    expect(comparePrediction(mission.expectedOutput, stdout).passed).toBe(true);
    expect(comparePrediction("", stdout).passed).toBe(false);
  });
});

// The relay machine plays these for real in relay-content.test.ts. These
// checks run even where the machine hasn't been built.
const terminalMissions = allMissions.filter((m) => m.kind === "terminal");

describe.each(terminalMissions)("$id", (mission) => {
  test("its checks and hidden checks are valid Python", () => {
    for (const code of [mission.checks, mission.hiddenChecks]) {
      expect(() => pyodide.runPython(`compile(${JSON.stringify(code)}, "checks", "exec")`)).not.toThrow();
    }
  });

  test("it has a solution, and a report has an answer", () => {
    expect(mission.solution.trim()).not.toBe("");
    if (mission.report) expect(mission.report.answer).not.toBe("");
  });

  test("it has no starter code", () => {
    expect(Object.values(mission.starters)).toEqual(["", "", ""]);
  });
});

test("maintenance pools contain distinct tasks with valid, consistent prerequisites", () => {
  for (const skill of new Set(reviewMissions.map((m) => m.reviewSkill))) {
    expect(skill).toBeTruthy();
    const pool = reviewMissions.filter((m) => m.reviewSkill === skill);
    expect(pool.length).toBeGreaterThanOrEqual(3);
    expect(new Set(pool.map((m) => m.prerequisite)).size).toBe(1);
    expect(missions.some((m) => m.id === pool[0].prerequisite)).toBe(true);
    expect(new Set(pool.map((m) => m.objective)).size).toBe(pool.length);
    for (const m of pool) {
      expect(m.assessment).toBe(false);
      expect(m.skills).toEqual([skill]);
    }
  }
});

describe.each(TRACKS)("optional $name placement", ({ id }) => {
  test("the runtime agrees with the answer key", async () => {
    for (const { code, answer } of placement[id]) {
      const result = await run(id === "agents" ? "python" : id, code, "");
      expect(result.error).toBeNull();
      expect(outputLines(result.stdout).at(-1)).toBe(answer);
    }
  });

  test("the recommendation reflects correct answers on this path", () => {
    const answers = placement[id].map((prompt) => prompt.answer);
    expect(suggestedSupport(id, answers)).toBe("challenge");
    expect(suggestedSupport(id, answers.slice(0, 2))).toBe("standard");
    expect(suggestedSupport(id, answers.slice(0, 1))).toBe("guided");
  });
});

test("dispatch practice exposes a stale reply before submission", async () => {
  const project = missions.find(m => m.id === "ts-dispatch-console")!;
  const broken = project.solution.replace("display.ticket === ticket", "true");
  const result = await runTsMission(broken, project.checks);
  expect(result.error).toBeNull();
  expect(result.checks.filter(check => !check.passed).map(check => check.label)).toEqual([
    "An old success cannot end a newer wait",
  ]);
});

test("the freight ledger exposes duplicate deliveries before submission", async () => {
  const project = missions.find(m => m.id === "ts-freight-ledger")!;
  const broken = project.solution.replace("seen.add(id);", "");
  const result = await runTsMission(broken, project.checks);
  expect(result.error).toBeNull();
  expect(result.checks.filter(check => !check.passed).map(check => check.label)).toEqual([
    "Count each receipt once across live posts and batches",
  ]);
});

test.each([
  ["WHERE copy_rank = 1", "WHERE 1 = 1", "Keep only the latest correction for each station and day"],
  ["UPPER(TRIM(f.callsign))", "f.callsign", "Match messy callsigns and skip unknown stations"],
  ["WHERE p.valid_from <= d.day", "WHERE 1 = 1", "Price each day at the rate in effect (lists wrongly priced days)"],
])("the fuel bill shows the %s mistake before submission", async (from, to, label) => {
  const project = missions.find(m => m.id === "sql-fuel-bill")!;
  const broken = project.solution.replace(from, to);
  expect(broken).not.toBe(project.solution);
  const result = await run("sql", broken, project.checks, "", project.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(check => !check.passed).map(check => check.label)).toEqual([label]);
});

test.each([
  ["undone.length = 0;", "", "Clear redo after a new move"],
  ["/^MOVE (?<dir>[NESW]) (?<steps>\\d+)$/", "/MOVE (?<dir>[NESW]) (?<steps>\\d+)/", "Report bad lines and ignore extra corrections"],
])("the route plotter shows the %s mistake before submission", async (from, to, label) => {
  const project = missions.find(m => m.id === "js-route-plotter")!;
  const broken = project.solution.replace(from, to);
  expect(broken).not.toBe(project.solution);
  const result = await runJsMission(broken, project.checks);
  expect(result.error).toBeNull();
  expect(result.checks.filter(check => !check.passed).map(check => check.label)).toEqual([label]);
});

test("a recursive relay can handle one and two hops directly", async () => {
  const relay = missions.find(m => m.id === "fix-the-relay")!;
  const result = await run("python", `def relay_delay(hops):
    if hops == 0:
        return 0
    if hops <= 2:
        return 3
    return 3 + relay_delay(hops=hops - 2)`, relay.checks, relay.hiddenChecks);
  expect(passedAll(result)).toBe(true);
});

test.each([
  ["wake-terminal", 'print("KR-7 terminal online")\nprint("debug")'],
  ["fix-the-fuel-report", 'tank_a, tank_b = "38", "45"\ntotal = 83\nprint("Total: 83 liters")\nprint("With reserve: 93 liters")'],
  ["investigate-outage", "def average_temp(xs): return sum(xs) // len(xs) if xs else None"],
])("%s rejects an incomplete report", async (id, code) => {
  const m = missions.find(mission => mission.id === id)!;
  const result = await run("python", code, m.checks, m.hiddenChecks);
  expect(result.error).toBeNull();
  expect(result.checks.some(check => !check.passed)).toBe(true);
});

const tiered = new Set(Object.values(import.meta.glob<string>("../src/content/act*/*.md", {
  query: "?raw", import: "default", eager: true,
})).filter(text => /^## Starter: guided$/im.test(text)).map(text => text.match(/^id: (.+)$/m)?.[1]));

// Shared debugging starters can deliberately contain syntax errors. Bosses
// can ask for several independent repairs in a single submission.
const guidedLessons = codeMissions.filter(m => tiered.has(m.id) ||
  (!m.assessment && !m.reviewSkill && m.language !== "python"));
test.each(guidedLessons)("$id gives Guided learners feedback on Run", async m => {
  const result = await run(m.language, m.starters.guided, m.checks, "", m.setup, m.subject);
  expect(result.error).toBeNull();
  const failures = result.checks.filter(check => !check.passed);
  expect(failures.length).toBeGreaterThan(0);
  if (!m.assessment) {
    expect(result.checks.some(check => check.passed)).toBe(true);
    expect(failures).toHaveLength(1);
  }
});

test.each([
  ["line->amps < line->limit", "line->amps <= line->limit", "Isolate at the limit"],
  ["trips += isolate(&lines[i]);", "trips = isolate(&lines[i]);", "Count both overloads"],
])("the switchyard exposes the %s mistake before submission", async (from, to, label) => {
  const project = missions.find(m => m.id === "c-cascade")!;
  const result = await run("c", project.solution.replace(from, to), project.checks);
  expect(result.error).toBeNull();
  expect(result.checks.filter(check => !check.passed).map(check => check.label)).toEqual([label]);
});

test.each([
  ["if (!next) return 0;", "if (!next) return 1;", "Preserve the last good recording"],
  ["free(a->data);", "", "Release and reset"],
])("the recorder flags %s mistakes during practice", async (from, to, label) => {
  const project = missions.find(m => m.id === "c-black-box")!;
  const result = await run("c", project.solution.replace(from, to), project.checks, "", project.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(check => !check.passed).map(check => check.label)).toEqual([label]);
});

test("the memory exchange catches stale marks on an otherwise working collector", async () => {
  const m = missions.find(m => m.id === "c-orphan-loop")!;
  const broken = m.solution.replace("p->marked = 0;", "");
  const result = await run("c", broken, m.checks, "", m.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(c => !c.passed).map(c => c.label)).toEqual(["Reset survivor marks"]);
});

test("the logbook practice checks catch incorrect tie breaking", async () => {
  const m = missions.find(m => m.id === "logbook-field-report")!;
  const broken = m.solution.replace("(-counts[key], key)", "-counts[key]");
  const result = await run("python", broken, m.checks, "", m.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(c => !c.passed).map(c => c.label)).toEqual(["Ties and spacing"]);
});

test("a broken maze preview exposes a missing turn and still draws the walls", async () => {
  const m = missions.find(m => m.id === "tunnel-rescue")!;
  const broken = m.solution.replace("zip(path, path[1:])", "zip(path, path[1:-1])");
  const result = await run("python", broken, m.checks, "", m.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(c => !c.passed).map(c => c.label)).toEqual(["Route follows centers"]);
  expect(result.events.filter(e => e.kind === "plot").length).toBeGreaterThan(1);
});

test("the field press catches flattened asset paths before submission", async () => {
  const m = missions.find(m => m.id === "press-manual")!;
  const broken = m.solution.replace("item.relative_to(source)", "item.name");
  const result = await run("python", broken, m.checks, "", m.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(c => !c.passed).map(c => c.label)).toEqual(["Both illustrations"]);
});

test("ice drift catches a score reset on a simultaneous collision at submission", async () => {
  const m = missions.find(m => m.id === "skiff-ice-drift")!;
  const broken = m.solution.replace("self.score += points", "self.score = points");
  const result = await run("python", broken, m.checks, m.hiddenChecks, m.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(c => !c.passed).map(c => c.label)).toEqual(["Last collection before loss"]);
});

test("the dispatch report rejects late returns counted as a next-week visit", async () => {
  const m = missions.find(m => m.id === "dispatch-return-ledger")!;
  const broken = m.solution.replace('== visits["cohort"] + 1', '> visits["cohort"]');
  const result = await run("python", broken, m.checks, "", m.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(c => !c.passed).map(c => c.label)).toEqual(["Late scans and repeated visits"]);
});

test("Gale watch rejects a monitor that transforms good samples but drops zero", async () => {
  const m = missions.find(m => m.id === "wind-monitor")!;
  const broken = m.solution.replace("if raw is None:", "if not raw:");
  const result = await run("python", broken, m.checks, m.hiddenChecks, m.setup);
  expect(result.error).toBeNull();
  expect(result.checks.filter(c => !c.passed).map(c => c.label)).toEqual([
    "Calibrate before deciding", "Only valid speeds once",
  ]);
});

const inspectionMissions = missions.filter(m => m.inspection);
describe.each(inspectionMissions)("$id inspection", (mission) => {
  test("the solution changes only fault lines", () => {
    expect(changedOutsideFaults(mission.starters.standard, mission.solution, mission.inspection!.faults)).toEqual([]);
  });
  test("fault-free changes are their own passing solution", async () => {
    if (mission.inspection!.faults.length) return;
    expect(mission.solution).toBe(mission.starters.standard);
    expect(passedAll(await run(mission.language, mission.starters.standard, mission.checks, mission.hiddenChecks, mission.setup))).toBe(true);
  });
  test("follows the difficulty ramp", () => {
    const rank = (id: string) => REGIONS.findIndex(r => r.id === id);
    if (regionMeta(mission.region).track !== "python") return;
    const r = rank(mission.region), n = mission.inspection!.faults.length;
    if (r <= rank("act2")) { expect(mission.inspection!.stated).toBe(true); expect(n).toBe(1); }
    else if (r <= rank("act5")) { expect(mission.inspection!.stated).toBe(true); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3); }
    if (n === 0) expect(r).toBeGreaterThanOrEqual(rank("act9"));
  });
});

const prompted = allMissions.filter(m => m.explain);

test("the first explain prompts are in place", () => {
  expect(prompted.map(m => m.id)).toEqual(expect.arrayContaining([
    "restart-outpost", "plan-the-survey", "bring-the-line-online",
    "logbook-field-report", "recover-the-archive", "extend-the-fleet",
  ]));
});

describe.each(prompted.map(m => [m.id, m] as const))("explain prompt in %s", (_, mission) => {
  test("it appears after a campaign mission", () => expect(mission.reviewSkill).toBeUndefined());
  test("exactly one option is correct and every wrong option says why", () => {
    const { options } = mission.explain!;
    expect(options.filter(o => o.correct)).toHaveLength(1);
    for (const option of options) {
      if (option.correct) expect(option.whyNot).toBe("");
      else expect(option.whyNot).not.toBe("");
    }
  });
  test("options are distinct", () => {
    const { options } = mission.explain!;
    expect(new Set(options.map(o => o.text)).size).toBe(options.length);
  });
});

test("explain prompts vary the position of the correct answer", () => {
  expect(new Set(prompted.map(m => m.explain!.options.findIndex(o => o.correct))).size).toBeGreaterThan(1);
});
