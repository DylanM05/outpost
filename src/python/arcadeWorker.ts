import type { loadPyodide } from "pyodide";
import { startArcade } from "./arcade";

const indexURL = new URL("/pyodide/", self.location.origin).href;
let frame: Awaited<ReturnType<typeof startArcade>>;

self.onmessage = async ({ data }) => {
  try {
    if (typeof data.source === "string") {
      const engine = await import(/* @vite-ignore */ indexURL + "pyodide.mjs") as { loadPyodide: typeof loadPyodide };
      const py = await engine.loadPyodide({ indexURL, packageBaseUrl: indexURL });
      frame = await startArcade(py, data.source);
    }
    const next = frame(data.dt ?? 0, data.axis ?? 0);
    self.postMessage(next, { transfer: [next.pixels.buffer] });
  } catch (error) {
    self.postMessage({ error: String(error).slice(-600) });
  }
};
