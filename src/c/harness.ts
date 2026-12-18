import audit from "./audit.c?raw";
import { createCompiler, type Compiler } from "@live-codes/clang-wasm";
import type { CheckResult, RunError, RunResult } from "../python/harness";

const MAX_OUTPUT = 20000;

export function loadClang(baseUrl?: string) {
  return createCompiler("c", {
    baseUrl,
    std: "gnu17",
    compileArgs: ["-Werror=return-type", "-Werror=implicit-function-declaration"],
  });
}

// The code under test comes first so it keeps its original line numbers and
// must include its own headers. Checks cannot appear in the learner's stdout.
function withChecks(code: string, checks: string, hidden: string, marker: string): string {
  return `${code}
#line 1 "checks.c"
#include <stdio.h>
#include <string.h>

static int op_hidden;
static void check(const char *name, int ok, const char *hint) {
    fprintf(stderr, "\\n${marker}%d\\t%d\\t%s\\t%s\\n", op_hidden, !!ok, name, ok ? "" : hint);
}

static void expect_int(const char *name, long long got, long long want) {
    char message[96];
    snprintf(message, sizeof message, "Expected %lld, got %lld.", want, got);
    check(name, got == want, message);
}

int main(void) {
    {
        ${checks}
    }
    op_hidden = 1;
    {
        ${hidden}
    }
    fprintf(stderr, "\\n${marker}done\\n");
    return 0;
}
`;
}

function failure(error: RunError, stdout = ""): RunResult {
  return {
    error, stdout: stdout.slice(0, MAX_OUTPUT), stdoutTruncated: stdout.length > MAX_OUTPUT,
    checks: [], events: [],
  };
}

export async function runCMission(compiler: Compiler, code: string, checks = "", hidden = "", setup = ""): Promise<RunResult> {
  const marker = "outpost-" + crypto.getRandomValues(new Uint32Array(4)).join("-") + ":";
  if (setup.trim() === "allocation-audit") code = audit + '#line 1 "main.c"\n' + code;
  const source = checks ? withChecks(code, checks, hidden, marker) : code;
  let result;
  try {
    result = await compiler.run(source);
  } catch (err) {
    if (!(err instanceof WebAssembly.RuntimeError)) throw err;
    return failure({ phase: "runtime", type: "C runtime trap", message: err.message, line: null });
  }
  const { errors, exitCode, stdout, stderr } = result;
  if (exitCode === null || errors.length) {
    const diagnostic = errors.find(message => /error:/.test(message)) ?? errors[0] ?? "Compilation failed.";
    const match = diagnostic.match(/main\.c:(\d+):\d+: (?:fatal )?error: (.*)$/);
    return failure({
      phase: "syntax", type: "Clang error", line: match ? Number(match[1]) : null,
      message: match?.[2] ?? diagnostic.replace(/^checks\.c:\d+:\d+: error: /, "While calling your code, "),
    });
  }

  const rows: CheckResult[] = [];
  let finished = !checks;
  const notes = [];
  for (const line of stderr.split("\n")) {
    if (!line.startsWith(marker)) {
      if (line) notes.push(line);
    } else if (line === marker + "done") {
      finished = true;
    } else {
      const [hidden, ok, label, detail = ""] = line.slice(marker.length).split("\t");
      rows.push({ label, passed: ok === "1", detail, hidden: hidden === "1" });
    }
  }
  if (exitCode !== 0 || !finished) {
    const reason = exitCode ? `Program exited with status ${exitCode}.` : "Program exited before all checks ran.";
    return failure({
      phase: "runtime", type: "C program stopped", line: null,
      message: [reason, ...notes].join("\n").slice(0, 1200),
    }, stdout);
  }
  return {
    stdout: stdout.slice(0, MAX_OUTPUT), stdoutTruncated: stdout.length > MAX_OUTPUT,
    checks: rows, events: [], error: null,
  };
}
