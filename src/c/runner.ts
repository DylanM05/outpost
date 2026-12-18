import { WorkerRunner } from "../workerRunner";

export class CRunner extends WorkerRunner {
  constructor() {
    super("C", () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }), 10000);
  }
}
