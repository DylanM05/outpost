import type { RunResult } from "./python/harness";
import type { RunnerStatus, RunOutcome } from "./python/runner";
import type { WorkerMessage, WorkerRequest } from "./python/worker";

type Pending = { resolve: (outcome: RunOutcome) => void; timer?: ReturnType<typeof setTimeout> };

// All single-file runners use the same message protocol. Startup and downloads
// finish before the worker announces "started" and the execution clock begins.
export class WorkerRunner {
  private worker: Worker | null = null;
  private pending = new Map<number, Pending>();
  private nextId = 1;
  private listeners = new Set<(status: RunnerStatus) => void>();
  status: RunnerStatus = "loading";

  constructor(
    private readonly name: string,
    private readonly makeWorker: () => Worker,
    private readonly limit = 5000,
  ) {
    this.spawn();
  }

  subscribe(listener: (status: RunnerStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  run(code: string, checks: string, hidden = "", options?: { setup?: string; stdin?: string }): Promise<RunOutcome> {
    if (!this.worker) this.spawn();
    const id = this.nextId++;
    const request: WorkerRequest = { id, code, checks, hidden, setup: options?.setup, stdin: options?.stdin };
    return new Promise((resolve) => {
      this.pending.set(id, { resolve });
      if (this.status !== "loading") this.setStatus("running");
      this.worker!.postMessage(request);
    });
  }

  dispose() {
    this.listeners.clear();
    this.fail("The session ended.");
  }

  private spawn() {
    this.setStatus("loading");
    const worker = this.makeWorker();
    worker.onmessage = (event: MessageEvent<WorkerMessage>) => this.handle(event.data);
    worker.onerror = (event) => this.fail(`The ${this.name} runtime stopped unexpectedly: ${event.message}`);
    this.worker = worker;
  }

  private handle(message: WorkerMessage) {
    switch (message.type) {
      case "boot-failed":
        this.fail(message.message);
        break;
      case "ready":
        if (this.pending.size === 0) this.setStatus("ready");
        break;
      case "started": {
        const pending = this.pending.get(message.id);
        this.setStatus("running");
        if (pending) pending.timer = setTimeout(() => this.timeout(message.id), this.limit);
        break;
      }
      case "result":
        this.settle(message.id, { kind: "finished", result: JSON.parse(message.json) as RunResult });
        break;
      case "failed":
        this.settle(message.id, { kind: "failed", message: message.message });
        break;
    }
  }

  private settle(id: number, outcome: RunOutcome) {
    const pending = this.pending.get(id);
    if (!pending) return;
    clearTimeout(pending.timer);
    this.pending.delete(id);
    pending.resolve(outcome);
    if (this.pending.size === 0) this.setStatus("ready");
  }

  private timeout(id: number) {
    this.settle(id, { kind: "timeout", seconds: this.limit / 1000 });
    this.fail("The previous run timed out.");
    this.spawn();
  }

  private fail(message: string) {
    this.worker?.terminate();
    this.worker = null;
    for (const id of [...this.pending.keys()]) this.settle(id, { kind: "failed", message });
    this.setStatus("unavailable");
  }

  private setStatus(status: RunnerStatus) {
    this.status = status;
    for (const listener of this.listeners) listener(status);
  }
}
