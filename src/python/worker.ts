// Runs learner code off the main thread. The runner terminates this worker if
// a run goes past its time limit, which is how infinite loops are stopped.
import type { PyodideInterface } from "pyodide";
import { preparePackages } from "./packages";
import { HARNESS_PY } from "./harness";

export type WorkerRequest = {
  id: number;
  code: string;
  checks: string;
  hidden: string;
  mode?: "python" | "sql";
  setup?: string;
  subject?: string;
  stdin?: string;
};

export type WorkerMessage =
  | { type: "ready" }
  | { type: "boot-failed"; message: string }
  | { type: "started"; id: number }
  | { type: "result"; id: number; json: string }
  | { type: "failed"; id: number; message: string }
  | { type: "crashed"; id: number };

const scope = self as unknown as {
  postMessage(message: WorkerMessage): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  location: Location;
};

// Pyodide is served from public/pyodide by the game's own server. An absolute
// URL keeps Vite from rewriting the import in development.
const indexURL = new URL(`${import.meta.env.BASE_URL}pyodide/`, scope.location.origin).href;

async function boot(): Promise<PyodideInterface> {
  const { loadPyodide } = (await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)) as typeof import("pyodide");
  const pyodide = await loadPyodide({ indexURL, packageBaseUrl: indexURL });
  pyodide.setStdin({ error: true });
  pyodide.runPython(HARNESS_PY);
  return pyodide;
}

const ready = boot();
ready.then(
  () => scope.postMessage({ type: "ready" }),
  (err: unknown) => scope.postMessage({ type: "boot-failed", message: String(err) }),
);

scope.onmessage = async (event) => {
  const { id, code, checks, hidden, mode, setup, subject } = event.data;
  const pyodide = await ready;
  try {
    if (mode !== "sql") await preparePackages(pyodide, setup);
  } catch (err) {
    scope.postMessage({ type: "failed", id, message: "Could not load the lesson package. " + String(err) });
    return;
  }
  scope.postMessage({ type: "started", id });
  const runMission = pyodide.globals.get(mode === "sql" ? "run_sql_mission" : "run_mission");
  try {
    const json =
      mode === "sql"
        ? (runMission(code, setup ?? "", checks, hidden) as string)
        : (runMission(code, checks, hidden, setup ?? "", subject ?? "") as string);
    scope.postMessage({ type: "result", id, json });
  } catch (err) {
    // Recursion through built-in functions (sum() over a generator that
    // recurses, say) grows the browser's stack, and can exhaust it before
    // Python's own recursion limit. That's fatal to this interpreter, so the
    // runner replaces the worker.
    const message = String(err);
    if (/Maximum call stack size exceeded|fatally failed/.test(message)) scope.postMessage({ type: "crashed", id });
    else scope.postMessage({ type: "failed", id, message });
  } finally {
    try {
      runMission.destroy();
    } catch {
      // Already unusable after a crash.
    }
  }
};
