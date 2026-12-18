import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { localCProject } from "../src/c/project";
import { loadClang, runCMission } from "../src/c/harness";
import { missions } from "../src/content";

const projects = missions.filter(m => m.language === "c" && m.assessment);
const cc = spawnSync("cc", ["--version"]).status === 0;

test.each(projects)("$id can be practiced outside Outpost", async mission => {
  const src = localCProject(mission, mission.solution);
  expect(src).not.toContain(mission.hiddenChecks);
  const compiler = await loadClang();
  try {
    const pass = await runCMission(compiler, src);
    expect(pass.error).toBeNull();
    expect(pass.stdout).toContain("PASS");
    const broken = localCProject(mission, mission.starters.standard);
    const fail = await runCMission(compiler, broken);
    expect(fail.error?.phase).toBe("runtime");
    expect(fail.stdout).toContain("FAIL");
  } finally {
    compiler.dispose();
  }
});

test.skipIf(!cc).each(projects)("$id builds with the local C compiler", mission => {
  const cwd = mkdtempSync(join(tmpdir(), "outpost-local-"));
  try {
    const source = mission.id + "-practice.c";
    const binary = mission.id + "-practice";
    writeFileSync(join(cwd, source), localCProject(mission, mission.solution));
    const build = spawnSync("cc", ["-std=c17", "-g", source, "-o", binary], { cwd, encoding: "utf8" });
    expect(build.status, build.stderr).toBe(0);
    const run = spawnSync(join(cwd, binary), [], { cwd, encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain("PASS");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
