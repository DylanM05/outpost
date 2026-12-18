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
