import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { runGoMission } from "../src/go/harness";
import { passedAll } from "../src/python/harness";

const module = await WebAssembly.compile(readFileSync("node_modules/@browserrun/go/yaegi.wasm"));

test("Go predictions run as ordinary programs and preserve Unicode", async () => {
  const r = await runGoMission(module, 'package main\nimport "fmt"\nfunc main() { fmt.Println("ridge ⚡", 7) }');
  expect(r.error).toBeNull();
  expect(r.stdout).toBe("ridge ⚡ 7\n");
});

test("Go reports individual checks independently from learner output", async () => {
  const r = await runGoMission(module, `package main
import "fmt"
func cells(x int) []int { fmt.Println(x); return []int{x, x+1} }`,
    'expect("first", cells(1), []int{1,2})', 'expect("next", cells(3), []int{3,5})');
  expect(r.error).toBeNull();
  expect(r.stdout).toBe("1\n3\n");
  expect(r.checks).toEqual([
    { label: "first", passed: true, detail: "", hidden: false },
    { label: "next", passed: false, detail: expect.stringContaining("3, 4"), hidden: true },
  ]);
  expect(passedAll(r)).toBe(false);
});

test("Go maps diagnostics to the editor and discards interpreter internals", async () => {
  const r = await runGoMission(module, "package main\nfunc fuel() int {\nreturn missing\n}", 'expect("fuel", fuel(), 1)');
  expect(r.error).toMatchObject({ line: 3, message: expect.stringContaining("missing") });
  const panic = await runGoMission(module, 'package main\nfunc main() { panic("ice") }');
  expect(panic.error).toMatchObject({ phase: "runtime", message: expect.stringContaining("ice") });
  expect(panic.error?.message).not.toContain("goroutine");
});

test("Go cannot pass a partial run by exiting after a successful example", async () => {
  const r = await runGoMission(module, 'package main\nimport "os"\nfunc halt() { os.Exit(0) }', 'expect("start", 1, 1)\nhalt()');
  expect(passedAll(r)).toBe(false);
});

test.each([
  ["|| aboard[box.ID]", "", "A repeat scan never boards twice"],
  ["box.KG > car.Limit", "box.KG >= car.Limit", "A corrected scan can board after a rejection"],
  ["return manifest\n}", 'if len(scans) > 0 { scans[0].ID = "changed" }\n    return manifest\n}', "Cargo records remain intact"],
])("the dispatch project rejects a broken load rule %s", async (before, after, label) => {
  const { missionsById } = await import("../src/content");
  const m = missionsById.get("go-storm-dispatch")!;
  const result = await runGoMission(module, m.solution.replace(before, after), m.checks, m.hiddenChecks);
  expect(result.error).toBeNull();
  expect(result.checks).toContainEqual(expect.objectContaining({ label, passed: false }));
});

test("a companion package can be imported only in the lesson that provided it", async () => {
  const setup = "package tally\nfunc Total(n int) int { return n*2 }";
  const code = 'package main\nimport "ridge/tally"\nfunc double(n int) int { return tally.Total(n) }';
  const checks = 'expect("two coils", double(3), 6)';
  expect(passedAll(await runGoMission(module, code, checks, "", setup))).toBe(true);
  expect((await runGoMission(module, code, checks)).error).not.toBeNull();
});

test.each([
  ["defer resp.Body.Close()", "", "Close on decoding and status failures", true],
  ["*report.WaveCM < 0", "*report.WaveCM <= 0", "Calm water", false],
  ["io.LimitReader(resp.Body, 4097)", "resp.Body", "Payload budget", true],
])("the forecast checks catch %s regressions", async (before, after, label, hidden) => {
  const { missionsById } = await import("../src/content");
  const m = missionsById.get("coast-forecast")!;
  const result = await runGoMission(module, m.solution.replace(before, after), m.checks, m.hiddenChecks);
  expect(result.error).toBeNull();
  expect(result.checks).toContainEqual(expect.objectContaining({ label, hidden, passed: false }));
});

test("Go command input is isolated from source code and resets between runs", async () => {
  const code = `package main
import ("os";"fmt";"bufio")
func main() {
    input := bufio.NewScanner(os.Stdin)
    for input.Scan() { fmt.Println(input.Text()) }
}`;
  const stdin = 'scan "rock pool"\nlog 🐚\n';
  const r = await runGoMission(module, code, "", "", "", stdin);
  expect(r.error).toBeNull();
  expect(r.stdout).toBe(stdin);
  expect((await runGoMission(module, code)).stdout).toBe("");
});

test.each([
  ["current := 1", "current := 2", "Explore and revisit"],
  ["now >= item.Until", "now > item.Until", "Expiry on the minute"],
])("the field guide catches %s regressions", async (before, after, label) => {
  const { missionsById } = await import("../src/content");
  const m = missionsById.get("tide-survey")!;
  const result = await runGoMission(module, m.solution.replaceAll(before, after), m.checks, m.hiddenChecks);
  expect(result.error).toBeNull();
  expect(result.checks).toContainEqual(expect.objectContaining({ label, passed: false }));
});
