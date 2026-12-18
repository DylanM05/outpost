import { WorkerRunner } from "../workerRunner";

export class TsRunner extends WorkerRunner {
  constructor() {
    super("TypeScript", () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }), 6000);
  }
}
