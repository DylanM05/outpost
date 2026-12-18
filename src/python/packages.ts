import type { PyodideInterface } from "pyodide";

const loaded = new WeakMap<PyodideInterface, Map<string, Promise<void>>>();

export async function preparePackages(py: PyodideInterface, setup = ""): Promise<void> {
  const pkg = setup.trim() === "python-arcade" ? "pygame-ce" : null;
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
      py.runPython("import os\nos.environ['PYGAME_HIDE_SUPPORT_PROMPT']='1'\nimport pygame");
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
