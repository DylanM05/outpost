import url from "@browserrun/go/yaegi.wasm?url";
import type { WorkerMessage, WorkerRequest } from "../python/worker";
import { runGoMission } from "./harness";

const send = (message: WorkerMessage) => self.postMessage(message);

async function load() {
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`Go download failed (HTTP ${response.status}).`);
  if (response.headers.get("content-type") === "application/wasm") {
    return WebAssembly.compileStreaming(response);
  }
  return WebAssembly.compile(await response.arrayBuffer());
}

const ready = load();
ready.then(() => send({ type: "ready" }), err => send({ type: "boot-failed", message: String(err) }));

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  const { id, code, checks, hidden } = data;
  try {
    const module = await ready;
    send({ type: "started", id });
    const result = await runGoMission(module, code, checks, hidden, data.setup, data.stdin);
    send({ type: "result", id, json: JSON.stringify(result) });
  } catch (err) {
    send({ type: "failed", id, message: String(err) });
  }
};
