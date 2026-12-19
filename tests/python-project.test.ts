import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, test } from "vitest";
import { missions } from "../src/content";
import { projectFiles } from "../src/content/fixtures";
import { HARNESS_PY } from "../src/python/harness";

const python = spawnSync("python3", ["--version"]).status === 0;

test.skipIf(!python)("the Logbook download runs as a standalone Python script", () => {
  const project = missions.find(m => m.id === "logbook-field-report")!;
  const cwd = mkdtempSync(join(tmpdir(), "outpost-logbook-"));
  try {
    const filename = project.id + ".py";
    const launch = (...args: string[]) => spawnSync("python3", [filename, ...args], { cwd, encoding: "utf8" });
    writeFileSync(join(cwd, filename), project.solution);
    writeFileSync(join(cwd, "my notes.txt"), "Sea SÉA\nsea");
    expect(launch("my notes.txt")).toMatchObject({
      status: 0, stdout: "File my notes.txt\nWords 3\na 3\ns 3\ne 2\né 1\n", stderr: "",
    });
    expect(launch()).toMatchObject({ status: 2, stdout: "", stderr: "Usage: main.py PATH\n" });
    expect(launch("missing")).toMatchObject({ status: 1, stdout: "", stderr: "Cannot read missing\n" });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

// Opt in on a desktop with a display and a Tk-enabled Python interpreter.
// Run a real event loop and inspect the canvas before closing each window.
const tkPython = process.env.OUTPOST_TK_PYTHON;
test.skipIf(!tkPython)("the desktop maze reenacts a seed and draws the route to the exit", () => {
  const mission = missions.find(m => m.id === "tunnel-rescue")!;
  const cwd = mkdtempSync(join(tmpdir(), "outpost-tk-"));
  try {
    writeFileSync(join(cwd, "tunnel-rescue.py"), mission.solution);
    const run = spawnSync(tkPython!, ["-c", String.raw`
import runpy
import sys
import tkinter as tk

drawings = []
original = tk.Tk.mainloop

def inspect(root):
    root.withdraw()
    def finish():
        canvas = next(iter(root.children.values()))
        strokes = [(canvas.coords(i), canvas.itemcget(i, "fill")) for i in canvas.find_all()]
        drawings.append(strokes)
        root.destroy()
    root.after_idle(finish)
    original(root)

tk.Tk.mainloop = inspect
for seed in (7, 9, 7):
    sys.argv = ["tunnel-rescue.py", str(seed)]
    runpy.run_path("tunnel-rescue.py", run_name="__main__")
assert len(drawings) == 3 and drawings[0] == drawings[2] and drawings[0] != drawings[1]
for strokes in drawings:
    route = [line for line, color in strokes if color == "#ffc35b"]
    assert route[0][:2] == [20, 20] and route[-1][2:] == [300, 220]
    assert all(a[2:] == b[:2] for a, b in zip(route, route[1:]))
`], { cwd, encoding: "utf8", timeout: 15000 });
    expect(run.status, run.stderr).toBe(0);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test.skipIf(!python)("the Field Press download publishes nested chapters and rebuilds in place", () => {
  const project = missions.find(m => m.id === "press-manual")!;
  const cwd = mkdtempSync(join(tmpdir(), "outpost-press-"));
  try {
    const filename = project.id + ".py";
    const publish = () => spawnSync("python3", [filename], { cwd, encoding: "utf8", timeout: 10000 });
    const write = (path: string, text: string | Buffer) => writeFileSync(join(cwd, path), text);
    const read = (path: string) => readFileSync(join(cwd, path), "utf8");
    mkdirSync(join(cwd, "notes/east"), { recursive: true });
    mkdirSync(join(cwd, "assets"), { recursive: true });
    write(filename, project.solution);
    write("template.html", "<title>{{title}}</title>{{body}}");
    write("notes/index.md", "# Routes\n\n[East](east/index.html)");
    write("notes/east/index.md", "# Ice\n\n![Cliff](../assets/cliff.png)");
    const data = Buffer.from([137, 80, 78, 71, 0, 255]);
    write("assets/cliff.png", data);
    expect(publish()).toMatchObject({ status: 0, stdout: "", stderr: "" });
    expect(read("site/index.html")).toContain('<a href="east/index.html">East</a>');
    expect(read("site/east/index.html")).toContain('<img alt="Cliff" src="../assets/cliff.png">');
    expect(readFileSync(join(cwd, "site/assets/cliff.png"))).toEqual(data);
    write("site/local.txt", "keep me");
    write("notes/east/index.md", "# Trail & Ice");
    expect(publish()).toMatchObject({ status: 0, stdout: "", stderr: "" });
    expect(read("site/east/index.html")).toBe("<title>Trail &amp; Ice</title><h1>Trail &amp; Ice</h1>");
    expect(read("site/local.txt")).toBe("keep me");
    expect(read("notes/east/index.md")).toBe("# Trail & Ice");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

const dataPython = process.env.OUTPOST_DATA_PYTHON;
test.skipIf(!dataPython)("desktop data libraries pass the dispatch exercises and CLI fixtures", () => {
  const cases = missions.filter(m => m.region === "act45" && m.kind === "code")
    .map(m => [m.id, m.solution, m.checks, m.hiddenChecks, m.setup]);
  expect(cases.at(-1)?.[0]).toBe("dispatch-return-ledger");
  const run = spawnSync(dataPython!, ["-c", HARNESS_PY + String.raw`
for name, source, visible, hidden, setup in json.load(sys.stdin):
    outcome = json.loads(run_mission(source, visible, hidden, setup))
    assert not outcome["error"], (name, outcome["error"])
    failures = [c for c in outcome["checks"] if not c["passed"]]
    assert outcome["checks"] and not failures, (name, failures)
`], { input: JSON.stringify(cases), timeout: 30000, encoding: "utf8" });
  expect(run.status, run.stderr).toBe(0);
}, 35000);

const RUN_TEST_FUNCTIONS = `
import glob
import importlib

passed = 0
for path in sorted(glob.glob("test_*.py")):
    module = importlib.import_module(path[:-3])
    for name, fn in vars(module).items():
        if name.startswith("test") and callable(fn) and fn.__module__ == module.__name__:
            fn()
            passed += 1
print(f"{passed} passed")
`;

test.skipIf(!python)("the weather post's facts hold for the field-job missions", () => {
  const cwd = mkdtempSync(join(tmpdir(), "outpost-weather-"));
  try {
    for (const [path, text] of Object.entries(projectFiles("weather-post"))) {
      mkdirSync(join(cwd, dirname(path)), { recursive: true });
      writeFileSync(join(cwd, path), text);
    }
    const run = (...args: string[]) => spawnSync("python3", ["-B", ...args], { cwd, encoding: "utf8" });
    const report = () => {
      const result = run("-m", "weatherpost", "report", "data/ridge.csv");
      expect(result.status, result.stderr).toBe(0);
      return result.stdout.trim().split("\n");
    };
    const before = report();
    expect(before.at(-1)).toBe("Skipped 2 unreadable lines");
    expect(before.slice(0, -1).map(line => line.slice(0, 10))).toEqual([
      "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04",
    ]);
    expect(before[1]).toContain("wind 19.0 m/s");
    expect(before[2]).toContain("low -2.5");
    expect(before.filter(line => line.includes("GALE"))).toEqual([]);
    expect(before.filter(line => line.includes("FROST"))).toEqual([before[2]]);
    const tests = run("-c", RUN_TEST_FUNCTIONS);
    expect(tests.status, tests.stderr).toBe(0);
    expect(tests.stdout.trim()).toBe("7 passed");

    const alerts = join(cwd, "weatherpost/alerts.py");
    writeFileSync(alerts, readFileSync(alerts, "utf8").replace("day.max_wind_ms >= GALE_KMH", "day.max_wind_ms * 3.6 >= GALE_KMH"));
    expect(report().filter(line => line.includes("GALE")).map(line => line.slice(0, 10))).toEqual(["2026-12-02"]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
