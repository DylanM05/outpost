import { runGoMission } from "../src/go/harness";
import { shoreProgram } from "../src/go/shore";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

const survey = missionsById.get("tide-survey")!;
const commands = "list\ninspect limpet\nsave limpet\nnext\nsave limpet\nnext\nsave star\njournal\nquit\nlist\n";
const responses = [
  "Kelp Steps | limpet, blenny, wrack",
  "A ridged cone fixed to the rock above the waterline.",
  "saved limpet",
  "Lantern Cove | anemone, limpet, prawn",
  "known limpet",
  "Basalt Arch | urchin, chiton, star",
  "saved star",
  "limpet@Kelp Steps, star@Basalt Arch",
].join("\n") + "\n";

test("the in-game field guide handles real stdin across three pages", async () => {
  const goModule = await WebAssembly.compile(readFileSync("node_modules/@browserrun/go/yaegi.wasm"));
  const result = await runGoMission(goModule, shoreProgram(survey.solution, "browser"), "", "", "", commands);
  expect(result.error).toBeNull();
  expect(result.stdout).toBe(responses);
});

test.skipIf(!installed)("the downloaded field guide produces the same journal over HTTPS", () => {
  const cwd = mkdtempSync(join(tmpdir(), "outpost-shore-"));
  try {
    writeFileSync(join(cwd, "shore.go"), shoreProgram(survey.solution, "desktop"));
    const result = spawnSync(go, ["run", "shore.go"], {
      cwd, input: commands, encoding: "utf8", timeout: 60000,
      env: { ...process.env, GOPROXY: "off", GOTOOLCHAIN: "local" },
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout.slice(result.stdout.indexOf("\n") + 1)).toBe(responses);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 65000);
