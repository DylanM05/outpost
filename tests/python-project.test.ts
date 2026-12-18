import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { missions } from "../src/content";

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
