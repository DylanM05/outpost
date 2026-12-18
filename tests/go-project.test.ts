import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { missionsById } from "../src/content";
import { localForecastProject } from "../src/go/project";

const project = missionsById.get("coast-forecast")!;
const go = process.env.OUTPOST_GO || "go";
const installed = spawnSync(go, ["version"]).status === 0;

test("forecast practice keeps the submitted client and excludes private cases", () => {
  const program = localForecastProject(project.solution);
  expect(program.match(/^package main$/gm)).toHaveLength(1);
  expect(program).toContain(project.solution.slice(project.solution.indexOf("func fetch")));
  expect(program).not.toContain("Payload budget");
});

test.skipIf(!installed)("the downloaded client talks to a loopback HTTPS server", () => {
  const cwd = mkdtempSync(join(tmpdir(), "coast-forecast-"));
  try {
    const file = "coast-forecast-practice.go";
    const run = (code: string) => {
      writeFileSync(join(cwd, file), localForecastProject(code));
      return spawnSync(go, ["run", file], {
        cwd, encoding: "utf8", timeout: 60000,
        env: { ...process.env, GOPROXY: "off", GOTOOLCHAIN: "local" },
      });
    };
    const result = run(project.solution);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.match(/^PASS/gm)).toHaveLength(4);
    const broken = run(project.solution.replace("*report.WaveCM < 0", "*report.WaveCM <= 0"));
    expect(broken.status).toBe(1);
    expect(broken.stdout).toContain("FAIL  calm");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 130000);
