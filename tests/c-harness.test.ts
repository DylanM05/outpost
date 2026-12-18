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

test("allocation audit counts blocks, simulates failure and detects invalid frees", async () => {
  const result = await runCMission(compiler, '#include <stdlib.h>\nint *new_int(void) { return calloc(1, sizeof(int)); }',
    'int *p = new_int(); check("one", op_live == 1 && op_size(p) == sizeof(int) && *p == 0, "");' +
    'op_fail_after = 0; check("failure", !realloc(p, 8) && op_size(p) == sizeof(int), "");' +
    'p = realloc(p, 8); check("resize", op_size(p) == 8 && op_live == 1, ""); free(p);' +
    'int value = 5; free(&value); check("bad free", op_invalid == 1 && op_live == 0, "");',
    'op_fail_after = 1; void *a = malloc(3); void *b = malloc(3);' +
    'check("second request", a && !b && op_live == 1, ""); free(a);', "allocation-audit");
  expect(result.error).toBeNull();
  expect(result.checks.filter(row => !row.passed)).toEqual([]);
  expect(result.checks).toHaveLength(5);
});

test("allocation audit preserves the learner's line numbers", async () => {
  const result = await runCMission(compiler, "int sample(void) {\n return unknown;\n}",
    'expect_int("sample", sample(), 3);', "", "allocation-audit");
  expect(result.error).toMatchObject({ phase: "syntax", line: 2 });
});
