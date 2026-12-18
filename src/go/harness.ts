import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI } from "@bjorn3/browser_wasi_shim";
import type { CheckResult, RunError, RunResult } from "../python/harness";

const OUTPUT_LIMIT = 20_000;

// Instrument a package without moving any of the learner's line numbers.
// Prediction programs already have their own main and run unmodified.
function instrument(code: string, checks: string, hidden: string, marker: string) {
  const imports = 'import (opFmt "fmt"; opOS "os"; opReflect "reflect"; opJSON "encoding/json")';
  const source = code.replace(/^[ \t]*package[ \t]+main\b/m, match => match + "; " + imports);
  return `${source}

func main() {
    private := false
    expect := func(label string, got interface{}, want interface{}) {
        ok := opReflect.DeepEqual(got, want)
        detail := ""
        if !ok {
            detail = opFmt.Sprintf("Expected %.160s, got %.160s.", opFmt.Sprintf("%#v", want), opFmt.Sprintf("%#v", got))
        }
        row, _ := opJSON.Marshal([]interface{}{label, ok, detail, private})
        opFmt.Fprintln(opOS.Stderr, "\\n${marker}" + string(row))
    }
    {
        ${checks}
    }
    private = true
    {
        ${hidden}
    }
    opFmt.Fprintln(opOS.Stderr, "\\n${marker}done")
}
`;
}

function diagnostic(stderr: string, code: string): RunError {
  const location = stderr.match(/\/main\.go:(\d+):\d+: /);
  const line = location ? Number(location[1]) : null;
  const panic = stderr.includes("panic:");
  const reason = stderr.match(/^run: (.+)$/m)?.[1] ?? stderr.trim().split("\n")[0];
  const message = reason.replace(/^\/main\.go:\d+:\d+: /, "").replace(/^reflect: /, "");
  return {
    phase: panic ? "runtime" : "syntax",
    type: panic ? "Go panic" : "Go error",
    line: line && line <= code.split("\n").length ? line : null,
    message: message || "The program ended before the checks finished.",
  };
}

// One fresh WASI instance per run. Its only filesystem is an in-memory directory
// containing main.go. No host folders, environment, or network are provided.
export async function runGoMission(module: WebAssembly.Module, code: string, checks = "", hidden = ""): Promise<RunResult> {
  const marker = "outpost-" + crypto.getRandomValues(new Uint32Array(4)).join("-") + ":";
  const source = checks ? instrument(code, checks, hidden, marker) : code;
  const file = new File(new TextEncoder().encode(source), { readonly: true });
  const output = new TextDecoder();
  const errors = new TextDecoder();
  let stdout = "";
  let stderr = "";
  let overflow = false;
  const wasi = new WASI(["yaegi", "/main.go"], [], [
    new OpenFile(new File([])),
    new ConsoleStdout(chunk => {
      stdout += output.decode(chunk, { stream: true });
      if (stdout.length > OUTPUT_LIMIT) {
        overflow = true;
        stdout = stdout.slice(0, OUTPUT_LIMIT);
      }
    }),
    new ConsoleStdout(chunk => {
      if (stderr.length < OUTPUT_LIMIT) stderr += errors.decode(chunk, { stream: true });
    }),
    new PreopenDirectory("/", new Map([["main.go", file]])),
  ], { debug: false });
  const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });
  const exit = wasi.start(instance as Parameters<WASI["start"]>[0]);
  const results: CheckResult[] = [];
  let finished = !checks;
  const messages = [];
  for (const line of (stderr + errors.decode()).split("\n")) {
    if (!line.startsWith(marker)) {
      if (line) messages.push(line);
    } else if (line === marker + "done") {
      finished = true;
    } else {
      const [label, passed, detail, hidden] = JSON.parse(line.slice(marker.length));
      results.push({ label, passed, detail, hidden });
    }
  }
  const error = exit !== 0 || !finished ? diagnostic(messages.join("\n"), code) : null;
  return {
    stdout: stdout + output.decode(), stdoutTruncated: overflow,
    error, checks: results, events: [],
  };
}
