import { WorkerRunner } from "../workerRunner";

export class GoRunner extends WorkerRunner {
  constructor() {
    super("Go", () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }));
  }
}
