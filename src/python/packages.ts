import type { PyodideInterface } from "pyodide";

const lessons = new Map([
  ["python-arcade", "pygame-ce"],
  ["python-pandas", "pandas"],
  ["python-pandas-cli", "pandas"],
  ["python-parquet", "pyarrow"],
  ["python-polars", "polars"],
]);

const loaded = new WeakMap<PyodideInterface, Map<string, Promise<void>>>();

export async function preparePackages(py: PyodideInterface, setup = ""): Promise<void> {
  const pkg = lessons.get(setup.trim());
  if (!pkg) return;
  let cache = loaded.get(py);
  if (!cache) {
    cache = new Map();
    loaded.set(py, cache);
  }
  let ready = cache.get(pkg);
  if (!ready) {
    ready = (async () => {
      await py.loadPackage(pkg);
      // Pyodide reports some package failures via its logger.
      if (pkg === "pygame-ce") py.runPython("import os\nos.environ['PYGAME_HIDE_SUPPORT_PROMPT']='1'\nimport pygame");
      else if (pkg === "pyarrow") py.runPython("import pyarrow.parquet");
      else py.runPython("import " + pkg);
    })();
    cache.set(pkg, ready);
  }
  try {
    await ready;
  } catch (error) {
    cache.delete(pkg);
    throw error;
  }
}
