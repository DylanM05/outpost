import type { WorkerMessage, WorkerRequest } from "../python/worker";
import { loadClang, runCMission } from "./harness";

const send = (message: WorkerMessage) => self.postMessage(message);

async function load() {
  // LAN deployments over HTTP lack Web Crypto. The isolated compiler worker
  // still needs SHA-256 to validate Clang's asset digests on those origins.
  if (!crypto.subtle) {
    const { sha256 } = await import("@noble/hashes/sha2.js");
    Object.defineProperty(crypto, "subtle", {
      value: {
        async digest(name: string, input: BufferSource) {
          if (name !== "SHA-256") throw new Error("Unexpected digest algorithm");
          const bytes = ArrayBuffer.isView(input)
            ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
            : new Uint8Array(input);
          return sha256(bytes).buffer;
        },
      },
    });
  }
  return loadClang(new URL("/clang/", self.location.href).href);
}

const ready = load();
ready.then(() => send({ type: "ready" }), err => send({ type: "boot-failed", message: String(err) }));

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  const { id, code, checks, hidden } = data;
  try {
    const compiler = await ready;
    send({ type: "started", id });
    const result = await runCMission(compiler, code, checks, hidden);
    send({ type: "result", id, json: JSON.stringify(result) });
  } catch (err) {
    send({ type: "failed", id, message: String(err) });
  }
};
