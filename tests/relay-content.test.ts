// Plays every terminal mission on the real relay machine: after setup alone
// some check must fail, and after typing the solution's commands into the
// shell (and giving the report's answer) every check must pass, hidden ones
// included. Skipped until `npm run vm` has built the machine.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allMissions } from "../src/content";
import { projectFiles } from "../src/content/fixtures";
import { checkCode, loadWorkspaceCode, projectStartCode, saveWorkspaceCode, seedCode, setupCode, withProjectStart, type CheckReply } from "../src/relay/checks";
import type { RelayMachine } from "../src/relay/machine";
import { machineBuilt, startMachine } from "./relay-support";

const terminalMissions = allMissions.filter((m) => m.kind === "terminal");

// The solution is the commands, one per line; comment lines are notes. A
// heredoc (cat > file <<'EOF' ... EOF) is typed as one command.
function commandsOf(solution: string): string[] {
  const commands: string[] = [];
  let heredoc: { end: string; lines: string[] } | null = null;
  for (const line of solution.split("\n")) {
    if (heredoc) {
      heredoc.lines.push(line);
      if (line === heredoc.end) {
        commands.push(heredoc.lines.join("\r"));
        heredoc = null;
      }
      continue;
    }
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const start = line.match(/<<-?\s*'?(\w+)'?/);
    if (start) heredoc = { end: start[1], lines: [line] };
    else commands.push(line);
  }
  return commands;
}

describe.skipIf(!machineBuilt)("terminal missions on the relay machine", () => {
  let machine: RelayMachine;
  beforeAll(async () => {
    machine = await startMachine();
  }, 120_000);
  afterAll(() => machine?.destroy());

  // The brief and commit a project mission starts from, as the session records them.
  let start: string | null = null;
  async function recordStart(mission: (typeof terminalMissions)[number]) {
    start = mission.workspaceFrom ? JSON.stringify(await machine.call(projectStartCode())) : null;
  }

  async function prepare(mission: (typeof terminalMissions)[number]) {
    await machine.reset();
    await machine.resize(100, 30);
    if (mission.rootSetup.trim()) await machine.call(setupCode(mission.rootSetup, true));
    if (mission.project) await machine.call(seedCode(mission.project, projectFiles(mission.project), true));
    if (mission.assessment && mission.workspaceFrom) {
      // Stand in for the checkpoint the release inherits: the previous mission, solved.
      const previous = terminalMissions.find(m => m.id === mission.workspaceFrom)!;
      if (previous.rootSetup.trim()) await machine.call(setupCode(previous.rootSetup, true));
      await machine.call(setupCode(previous.setup + "\n" + previous.solution));
    }
    if (mission.setup.trim()) await machine.call(setupCode(mission.setup));
    await recordStart(mission);
    await machine.restartShell();
  }

  async function checks(mission: (typeof terminalMissions)[number], answer: string) {
    const visible = withProjectStart(mission.checks, start);
    // The session gives project checks two minutes; so does this test.
    const reply = await machine.call<CheckReply>(checkCode(visible, mission.hiddenChecks, answer, mission.scene), false,
      mission.projectCheckpoint || mission.project ? 120_000 : undefined);
    expect(reply.error).toBeNull();
    return reply.checks;
  }

  it.each(terminalMissions.map((m) => [m.id, m] as const))("%s", async (_, mission) => {
    await prepare(mission);
    const untouched = await checks(mission, "");
    expect(untouched.length).toBeGreaterThan(0);
    expect(untouched.some((c) => !c.passed), "some check should fail before any work").toBe(true);

    if (mission.id === "keep-the-data") {
      // Parsing alone worked at the last checkpoint. Check should now show the missing data.
      expect(untouched).toContainEqual(expect.objectContaining({ label: "search ICE", hidden: false, passed: false }));
    }

    for (const line of commandsOf(mission.solution)) {
      // pytest takes seconds under emulation, and much longer on a busy host.
      const prompt = machine.nextPrompt(120_000);
      machine.type(line + "\r");
      await prompt;
    }
    if (mission.id === "keep-the-data") {
      // A learner who tried the example will have local data outside Git.
      await machine.call(setupCode("cd project && python3 fieldlog.py add Yesterday"));
    }
    const solved = await checks(mission, mission.report?.answer ?? "");
    expect(solved.filter((c) => !c.passed)).toEqual([]);
    if (mission.id === "add-the-command") {
      expect(solved).toContainEqual(expect.objectContaining({ label: "Example command", hidden: false }));
    }
    if (mission.id === "keep-the-data") {
      expect(solved).toContainEqual(expect.objectContaining({ label: "search ice", hidden: true }));
    }
  }, 300_000);

  it("prove it rejects five happy-path tests", async () => {
    const mission = terminalMissions.find(m => m.id === "prove-it-with-tests")!;
    await prepare(mission);
    const tests = Array.from({ length: 5 }, (_, i) =>
      "def test_add_" + i + "():\n    from core import add_entry\n    assert add_entry('log', 'rain', [])['text'] == 'rain'");
    await machine.call(setupCode("cd project\ncat >test_core.py <<'PY'\n" + tests.join("\n") + "\nPY\ngit add test_core.py && git commit -qm Tests"));
    const result = await checks(mission, "");
    expect(result.filter(c => !c.hidden && !c.passed)).toEqual([]);
    expect(result.some(c => c.label.includes("Broken version") && !c.passed)).toBe(true);
    await machine.call(setupCode("echo own > project/brief.txt"));
    expect((await checks(mission, "")).find(c => c.label === "Original brief")?.passed).toBe(false);
  }, 300_000);

  it("open field carries an original project between checkpoints", async () => {
    const field = terminalMissions.filter(m => m.region === "act49");
    const steps = [
      field[0].solution.replace("echo fieldlog", "echo own"),
      field[1].solution,
      "cd project && echo 'print(42)' > core.py && git add core.py && git commit -qm Core",
      "cd project && cp core.py own.py && git add own.py && git commit -qm Command",
      "cd project && echo 'print(24)' >> own.py && git commit -qam Store",
      'cd project && for i in 1 2 3 4 5; do echo "def test_$i(): assert 1" >> test_core.py; done && git add test_core.py && git commit -qm Tests',
      "cd project && printf '%s\\n' '## How to run it' '~~~' 'python3 own.py' '~~~' >> README.md && git commit -qam Release && git tag -a v1.0 -m v1.0",
    ];
    let home = "";
    for (const [index, step] of steps.entries()) {
      const mission = field[index];
      await machine.reset();
      if (mission.rootSetup) await machine.call(setupCode(mission.rootSetup, true));
      if (index) {
        expect(mission.workspaceFrom).toBe(field[index - 1].id);
        await machine.call(loadWorkspaceCode(home));
      }
      await machine.call(setupCode(mission.setup));
      await recordStart(mission);
      expect((await checks(mission, "")).some(c => !c.passed)).toBe(true);
      await machine.call(setupCode(step));
      expect((await checks(mission, "")).filter(c => !c.passed)).toEqual([]);
      home = await machine.call<string>(saveWorkspaceCode(1_000_000));
    }
  }, 600_000);

  it("build the core grades the last commit, not uncommitted files", async () => {
    const mission = terminalMissions.find(m => m.id === "build-the-core")!;
    await prepare(mission);
    // The implementation is written but only a README change is committed.
    const uncommitted = mission.solution.replace("git add core.py && git commit -qm 'Store and find notes'",
      "echo more >> README.md && git commit -qam 'Update the plan'");
    await machine.call(setupCode(uncommitted));
    const failed = (await checks(mission, "")).filter(c => !c.passed).map(c => c.label);
    // The acceptance tests can't run without a committed core.py.
    expect(failed).toEqual(["Core file committed"]);
    // Editing files in the home folder can't change the graded brief.
    await machine.call(setupCode("echo own > ~/project/brief.txt; echo own > ~/.project-brief"));
    expect((await checks(mission, "")).find(c => c.label === "Original brief")?.passed).toBe(false);
  }, 300_000);

  it("ship it needs an annotated tag on a clean, runnable release", async () => {
    const mission = terminalMissions.find(m => m.id === "ship-it")!;
    const failing = async (extra: string) => {
      await prepare(mission);
      await machine.call(setupCode(mission.solution + "\n" + extra));
      return (await checks(mission, "")).filter(c => !c.passed).map(c => c.label);
    };
    expect(await failing("git tag -d v1.0 && git tag v1.0")).toEqual(["Annotated tag v1.0"]);
    // A chain that began from the fieldlog example can't be released.
    await prepare(mission);
    await machine.call(setupCode(mission.solution));
    start = JSON.stringify({ ...JSON.parse(start!), example: true });
    expect((await checks(mission, "")).filter(c => !c.passed).map(c => c.label)).toEqual(["Your own project"]);
    // With no checkpoint on this device, a project built here passes on its committed brief.
    await prepare(mission);
    start = JSON.stringify({ brief: "", base: "", example: false });
    await machine.call(setupCode(mission.solution));
    expect((await checks(mission, "")).filter(c => !c.passed)).toEqual([]);
    expect(await failing("echo draft >> core.py")).toEqual(["Nothing left uncommitted"]);
    expect(await failing("echo x > later.txt && git add later.txt && git commit -qm Later")).toEqual(["Tag on the latest commit"]);
    expect(await failing("git tag -d v1.0 && sed -i 's/fieldlog.py list/fieldlog.py lst/' README.md && git commit -qam Typo && git tag -a v1.0 -m v1"))
      .toEqual(["README runs: python3 fieldlog.py lst"]);
  }, 600_000);

  it("fix-the-gale distinguishes a calm-only test from one using a new constant", async () => {
    const mission = terminalMissions.find(m => m.id === "fix-the-gale")!;
    await prepare(mission);
    const regression = async () => (await checks(mission, "")).find(c => c.label === "The test catches the original bug");
    await machine.call(setupCode(mission.solution
      .replace("max_wind_ms=19.0", "max_wind_ms=0.0")
      .replace('"GALE" in classify(day)', "classify(day) == []")));
    expect(await regression()).toMatchObject({ passed: false });

    await machine.call(setupCode(`cd weather-post
echo 'GALE_MS = GALE_KMH / 3.6' >> weatherpost/alerts.py
cat > test_alerts.py <<'EOF'
from weatherpost.alerts import GALE_MS, classify
from weatherpost.summary import DaySummary

def test_warning():
    assert "GALE" in classify(DaySummary("2026-12-02", 3, 6, 4, GALE_MS + 1))
EOF`));
    expect(await regression()).toMatchObject({ passed: true });
  }, 300_000);

  it("fix-the-gale rejects a calm-only test even when it imports a new constant", async () => {
    const mission = terminalMissions.find(m => m.id === "fix-the-gale")!;
    await prepare(mission);
    await machine.call(setupCode(mission.solution
      .replace("import classify", "import GALE_MS, classify")
      .replace("max_wind_ms=19.0", "max_wind_ms=0.0")
      .replace('"GALE" in classify(day)', "classify(day) == []")
      + "\necho 'GALE_MS = GALE_KMH / 3.6' >> weatherpost/alerts.py"));
    const failed = (await checks(mission, "")).filter(c => !c.passed);
    expect(failed.map(c => c.label), JSON.stringify(failed)).toEqual(["The test catches the original bug"]);
  }, 180_000);

  it("add-since rejects dates alone and reports missing the warnings", async () => {
    const mission = terminalMissions.find(m => m.id === "add-since")!;
    await prepare(mission);
    await machine.call(setupCode(mission.solution + `
sed -i 's/print(figures, .*/print(day.day if args.since else figures)/' weatherpost/cli.py`));
    const failed = (await checks(mission, "")).filter(c => !c.passed);
    expect(failed.map(c => c.label), JSON.stringify(failed)).toEqual([
      "The report starts on 3 December",
      "The usual report keeps all four days",
    ]);
  }, 180_000);

  it("coast-filter restores the local server and accepts a saved, two-step pipeline", async () => {
    const mission = terminalMissions.find(m => m.id === "coast-filter")!;
    await prepare(mission);
    const download = machine.nextPrompt();
    machine.type('url=http://127.0.0.1:8047/waves.json; curl -fsS "$url" > saved.json\r');
    await download;
    const saved = await machine.call<string>(saveWorkspaceCode(1_000_000));
    await machine.reset();
    await machine.call(setupCode(mission.rootSetup, true));
    await machine.call(loadWorkspaceCode(saved));
    await machine.restartShell();
    const filter = machine.nextPrompt();
    machine.type("jq -r '.stations[] | select(.cm < 90) | .id' saved.json > open.txt\r");
    await filter;
    expect((await checks(mission, "")).filter(c => !c.passed)).toEqual([]);
    expect(await machine.call("result = run('curl -fsS http://127.0.0.1:8047/waves.json').out == read('saved.json')")).toBe(true);
  }, 180_000);

  it("count-the-faults accepts a longer pipeline", async () => {
    const mission = terminalMissions.find(m => m.id === "count-the-faults")!;
    await prepare(mission);
    const prompt = machine.nextPrompt();
    machine.type("cat logs/week.log | grep -i fault | wc -l\r");
    await prompt;
    const result = await checks(mission, mission.report!.answer);
    expect(result.filter(check => !check.passed)).toEqual([]);
  }, 120_000);

  it.each([
    ["bring-the-line-online", "sed -i '/frequency/d' relay6/config/beacon.conf", "each set frequency"],
    ["version-logscan", "cd logscan && git init -q && touch .gitignore && git add .gitignore README.md logscan.py && git commit -qm 'Add logscan'", "Git ignores logs"],
    ["which-setting-wins", "cd tools && git config set --local user.email ranger@kestrel.ridge", "local email override"],
    ["hold-the-callsign", "callsign=KR-RELAY-1; echo 'Calling from $callsign'", "echo printed"],
    ["count-the-faults", "cat logs/week.log | wc -l", "counted with a pipe"],
  ])("%s rejects a shortcut that misses the objective", async (id, command, label) => {
    const mission = terminalMissions.find(m => m.id === id)!;
    await prepare(mission);
    const prompt = machine.nextPrompt();
    machine.type(command + "\r");
    await prompt;
    const result = await checks(mission, mission.report?.answer ?? "");
    expect(result.find(check => check.label.includes(label))?.passed).toBe(false);
  }, 120_000);
});
