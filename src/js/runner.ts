import { WorkerRunner } from "../workerRunner";

export class JsRunner extends WorkerRunner {
  constructor() {
    super("JavaScript", () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }));
  }
}
