import { afterAll, beforeAll, expect, test } from "vitest";
import { loadClang, runCMission } from "../src/c/harness";
import { passedAll } from "../src/python/harness";

let compiler: Awaited<ReturnType<typeof loadClang>>;
beforeAll(async () => { compiler = await loadClang(); });
afterAll(() => compiler?.dispose());

test("C prediction runs a complete translation unit", async () => {
  const r = await runCMission(compiler, '#include <stdio.h>\nint main(void) { puts("online"); }');
  expect(r.error).toBeNull();
  expect(r.stdout).toBe("online\n");
});

test("C checks preserve learner output and separate visible and hidden scopes", async () => {
  const r = await runCMission(compiler, '#include <stdio.h>\nint ping(int n) { puts("sent"); return n+1; }',
    'int n = 7; expect_int("sent", ping(n), 8);', 'int n = 0; expect_int("reset", ping(n), 0);');
  expect(r.error).toBeNull();
  expect(r.stdout).toBe("sent\nsent\n");
  expect(r.checks).toEqual([
    { label: "sent", passed: true, detail: "", hidden: false },
    { label: "reset", passed: false, detail: "Expected 0, got 1.", hidden: true },
  ]);
});

test("Clang reports the editor line and recovers for a later program", async () => {
  const bad = await runCMission(compiler, "int answer(void) {\n return missing;\n}", 'expect_int("answer", answer(), 4);');
  expect(bad.error).toMatchObject({ phase: "syntax", line: 2, message: expect.stringContaining("missing") });
  const good = await runCMission(compiler, "int answer(void) { return 4; }", 'expect_int("answer", answer(), 4);');
  expect(passedAll(good)).toBe(true);
});

test("traps and premature exits cannot clear a C lesson", async () => {
  const trap = await runCMission(compiler, "int main(void) { __builtin_trap(); }");
  expect(trap.error?.phase).toBe("runtime");
  const exit = await runCMission(compiler, "#include <stdlib.h>\nvoid stop(void) { exit(0); }",
    'expect_int("ok", 1, 1); stop();', 'expect_int("later", 0, 1);');
  expect(passedAll(exit)).toBe(false);
  expect(exit.error?.phase).toBe("runtime");
});
